# Afterwish: Chapter 2, Act IV, Letting Go

Written 2 Dec 2026 (evening), after Act III shipped (1.11.0). **Not built.** The ending decides what the queen, the
hero and Maelis become, and it touches Chapter 1's Unwish, so it is Ko Ko's call. Three endings are below. The
mechanics and systems work with any of them, so they can be built as soon as an ending is chosen.

## Where Act III leaves us

- The hero has the Step back (cap 75). Maelis is held at the edge of the last moment, still.
- The woman in white and gold is Maren, the hero's mother (Chapter 1). The wish is gone (the hero gave it back in
  Chapter 1's Unwish), but she holds the last moment anyway, by her own will, with nothing but her own two hands.
  Her hands relaxed a little when the hero came. "She is still waiting."
- Behind her: what made the old gods (the Drowned Archive's prophecy: "whoever drinks first wears the crown that
  does not end"). Maelis wanted to drink from it.
- Chapter 1's Unwish is done: the wish let go of everyone. What holds now is Maren herself. No wish can be given back
  to free her: she can only be asked. (Act III's own text says only "the queen". The player knows from Chapter 1's
  Story so far; the hero, without memories in Lacuna, does not, yet.)

## Three endings (choose one)

| | A. Letting go | B. Bringing her through | C. Holding the door |
| --- | --- | --- | --- |
| What happens | The hero asks her to let go, and she does: the moment ends, and she rests. The door closes. | The hero carries the queen's moment into Lacuna. She wakes in Sunmere, with no memory of the wish. | The queen can't let go without the thing behind her coming through, so the hero takes her place, holding the door, until a way is found. The Hounds pull them back. |
| Tone | Bittersweet, closed. Mirrors Chapter 1: then the wish let go; now she does. | Hopeful, open. A new character in town. | Tense, open. A cliffhanger. |
| Maelis | Free, with nothing left to want. She stays in Sunmere, watched by Thessaly: a redemption thread for later. | She follows the queen through: the two of them, mother's court and daughter's grudge, in one town. | Held where she is, beside the door. |
| Chapter 3 hook | What made the old gods is still behind a shut door, and someone else is looking for it. | The queen remembers, a piece at a time. Each piece is a door. | Find another way to shut it. |
| Risk | Least new lore to keep straight. | The biggest change: a new major NPC. | It may feel like it ends on a "no". |

My lean is **A**. It closes Chapter 2 on its own theme (letting go), mirrors Chapter 1 without repeating it (a wish
gave way there; a person does here), and leaves a clean, ominous hook.

## New flavours (with any ending)

| Flavour | Where | What it does |
| --- | --- | --- |
| **Footfalls** | the act's foes, then the final boss | Your past catches up: marks appear where you stood about 1.6 s ago and land 0.9 s later. Keep moving forward; never double back. It is the first mechanic in the game that reads *your* movement, not the boss's. (Foreshadowed by Maelis's pacing footprints in the Last Moment.) |
| **Her light** | the final fight | The final boss shields itself three times (at 75%, 50% and 25%). The queen opens a pool of light. Stand in it for 2 s to break the shield and stagger the boss, while its attacks keep coming. A positional objective, one new rule, readable at a glance. |
| **Let go** (only with ending A) | the last phase | One button: let go of a woven thread (your choice) and end the last phase at once. The thread is gone for good, with a keepsake in its place (cosmetic). It's optional: you can also just win the fight. It mirrors what you will ask of her. |

Why these, from research:
- Players say they would rather have existing systems deepened than another separate framework to learn. So the
  act's systems extend the Loom and the Step rather than adding a third currency.
- Elaborate mechanics land best in small doses, on a base players already know. So the act gets one new rule per fight,
  with Footfalls, then Her light, each taught on foes first.
- One well-tuned mechanic is enough, with clear visual feedback. Footfalls marks glow where you were, so the cause is
  never in doubt.

**Built and tested, on no foe yet:**
- *Footfalls* (1.11.2): attack shape `footfalls` (`dur`, `every`, `lag`, `fall`, `radius`). The server keeps each
  hero's last 4 s of positions; they are never sent over the network.
- *Her light* (1.11.8): a boss def's `lights: [0.75, 0.5, 0.25]`. It has a shield, a pool across the arena, 2 s of
  standing in it to break the shield, and a 3 s stagger. Events `lightOpen`, `lightStep` and `lightBreak` (all public),
  with a pool and a light column drawn until the shield breaks.

## Systems

- **A fourth socket on each skill** (after the act's second boss). More room for Patterns.
- **The Step to 100.**
  - At 90, *Held Breath*: a Step's stopped moment lasts 50% longer, so more hops and strings, and in co-op allies see it.
  - At 100, *Shared*: your Step fills every ally within 20 m by a quarter of a gauge. Co-op's first Step-to-Step link.
- **Eternal Mending** (late in the act): three Immortal threads and a big pile of Skeins mend into an Eternal. It's
  rare, and a reason to keep Immortals rather than unravel them.

## Story sketch (ending A)

1. **Morning in the Seam** (Rowan): the Seam has started to move, very slowly. The ash is falling now.
2. **Footsteps** (Juni): new foes, the Remembered, walk where you walked. Learn Footfalls on 15 of them.
3. **The Thing Behind** (Thessaly): as the moment loosens, things come through from behind the queen.
4. **Maelis** (Ilse): speak to Maelis, held at the edge. She tells you what the crown that does not end was for.
   No fight: a talk, and a choice of words with no wrong answer.
5. **A Mid-Act Boss** (Corve): the first thing to come through whole.
6. **The Fourth Thread** (Sorrel): a fourth socket; make a Pattern on all four skills.
7. **What She Kept** (all of them): reach the queen; the final fight, with Her light.
8. **Letting Go** (Rowan): you ask her to let go. She opens her eyes and says your name (the reader never sees it). She rests.
   The door closes. End of Chapter 2.

## Open questions for Ko Ko

1. Which ending, A, B or C (or another)?
2. Does the hero learn their name at the end, kept off screen (my suggestion), or stay nameless?
3. The final boss, "what made the old gods": a thing with a face, or a place (a well, a light), fought through its
   guardians?

## Part one, built on the `act-iv` branch (not released)

Everything that holds for any ending, ready to ship once the ending is chosen:
- **The Loosening** (`loosening`), off the Seam (opens after Act III). The held moment starting to move: ash falling,
  a crowd's sound behind the wall. Its foes are the Remembered (Footfalls, a short trail, 14 m reach), the Uncalled
  (from behind the wall) and the Stilled. Four glimmers: Ash, falling; A crowd behind the wall; A wall made of her;
  Her hands.
- **Orison, the First Through** (15,500): Footfalls for 6 s (a mark every 0.45 s); a spiral below 70%; a ring below
  45%; it calls the Remembered. It waits in its room like Act III's bosses. Bots: 91 s (strong warrior), 118 s (weaker),
  218 s (mage); at Nightmare, 156 s with one knock-out, for a bot that never moves (which Footfalls punishes).
- **Five quests:** Morning in the Seam (Rowan, reach it), Footsteps (Juni, 15 Remembered), The Thing Behind (Thessaly,
  three glimmers), The First Through (Corve, Orison), The Fourth Thread (Sorrel, a 4-pattern, new goal `pattern: 4`).
- **A fourth Loom socket** after Orison. Casebook pages, boss lines, scenes (arrival, Orison's start and end),
  greetings, and a Story so far entry.
- **Stand-in models:** the Remembered on the Husk, the Uncalled on the Veiled, Orison on the Choir. Each wants its own
  Tripo model (about 105 to 135 credits each) once the act is approved.
- **Not yet:** the last three quests (Maelis, the final fight with Her light, the ending), the Step to 100 and its
  milestones, Eternal Mending. Those wait on the ending. No sticker for Orison yet: a `late` one would change what
  the Unheld title asks for.

## Built (1.12.0), ending A with more mystery

Ko Ko (2 Dec, 21:16): "I trust the direction... However, I would like a bit more mystery rather than a clear cut answer
in the end of the acts (like many popular series)." So the act answers one question (she lets go) and opens more:
- **What happens:** you ask her to let go, and she does. The door behind the throne closes on its own, "like someone
  closing it from the other side".
- **Left open on purpose:**
  - Where she went: when the light comes back she is gone, and nobody saw her go. Juni heard someone laugh softly.
  - Where Maelis went: her footprints lead to where the queen stood, and stop.
  - What is behind the wall: Maelis says "It isn't a god behind there. It's a question. Whoever answers it first..."
    and is caught mid-sentence. The Weight is never named past that, never seen whole, and only goes back through.
  - Your name: spoken, never shown. You can never quite say it back.
  - A new page in the archive's locked case. Thessaly won't read it aloud.
  - The painting in the Pale Keep: the baby is back in her arms, its face turned away.
- **The last three quests:** What Maelis Wanted (Ilse, her words in the Last Moment), What She Kept (Rowan, the Weight)
  and Letting Go (Rowan, a white-and-gold ribbon on the floor). The Weight's room stays empty during Letting Go.
- **The Weight** (22,000): a tether, held marks on a tick (with the rewind window), a lattice from 70%, Footfalls from
  50%, and it calls the Uncalled. Her light opens three times (75%, 50%, 25%), about 7 m from the nearest hero on the
  side away from it, so it is always on screen. Bots: 106 s (strong warrior), 143 s (weaker), 238 s (mage), 182 s at
  Nightmare; no knock-outs.
- **The Step to 100:** Held Breath at 90 (after a Step the gauge starts a quarter full) and Shared at 100 (your Step
  fills a quarter of the gauge of allies within 20 m). Past 75, every level costs the same (4,694): 75 to 100 is
  117,350 Skeins.
- **Models:** Orison and the Weight, Tripo run 46889929869. The Remembered and the Uncalled still use stand-ins (the
  Husk and the Veiled, tinted).
- **Not built:** Eternal Mending; Let go (the optional thread sacrifice). They're left for later if wanted.

