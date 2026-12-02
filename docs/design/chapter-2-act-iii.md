# Afterwish: Chapter 2, Act III, The Seam

Designed and built 2 Dec 2026 (evening), while Ko Ko was out: "keep working on future content, research and bug hunt".
It follows Act II (`chapter-2-act-ii.md`), where Maelis escaped through the door with a thread pulled out of the hero.

## In one breath

The thread Maelis took is the hero's Step. With it, **she can stop time**. The door behind the Pale Keep's throne won't
shut, because part of the hero is on the other side. The Hounds go through, into **the Seam**: the wound between Lacuna
and Votum, where the last day of Votum is held still, moment by moment. Courtiers stand mid-step, the fire is caught
mid-flicker, and ash hangs in the air. Its keeper, **the Clockless**, holds every moment until its tick, then lets them
all go at once. At the end, in the last held moment of all, Maelis waits with the stolen thread. Beyond her, frozen
still, is a woman in white and gold: the queen (Maren, the hero's mother), still holding the moment from ending. Not with
the wish (the hero gave it back in Chapter 1), but with her own two hands. "She is still waiting."

## New flavours

| Flavour | Where | What it does |
| --- | --- | --- |
| **The tick** | the Clockless | Its attacks don't land when they're made. Each is held, its telegraph filling, until its tick, then everything lands at once. Read the whole picture and find the gap. |
| **Stolen Step** | Maelis, Thread-Bearer | She stops time with your thread. You can't act for a moment while she marks cuts around you, which land the instant time restarts. **Parry as it restarts** to turn every cut, or, with a full gauge, **press V in her stopped moment**: you Step inside it, cut her, and her cuts never land. |
| **Patterns** | the Loom | Set bonuses: the same Thread kind on 2 skills, and on all 4. Shown green when on, grey when not yet. |
| **Mending** | the Loom | Three spare threads of one rarity, and Skeins, make one thread of the next rarity (up to Immortal; Eternal still only drops). |
| **Longer Step** | the Loom | The cap rises from 50 to 75. New milestones at 60 and 75. |

Why these, from research:
- Set bonuses are a loved, readable layer (the 2- and 5-piece set bonuses of Wuthering Waves, Genshin and Star Rail), with
  green text for "on".
- A time-stop boss needs a free counter: Hades II players asked that the answer to Chronos's stop not be gated behind
  the fight it appears in. So parrying the restart always works; V is a bonus.
- A fight should be easy to survive if you focus on surviving, and hard to finish (Titan Souls).

## Systems

### Patterns (set bonuses)
- **Counting:** a kind counts once for each skill that has at least one thread of it woven. An Eternal thread's second
  kind counts too.
- **2-pattern:** the kind on 2 skills. **4-pattern:** on all 4.

| Kind | 2 skills | All 4 |
| --- | --- | --- |
| Keen | +5% damage (all) | +15% damage to bosses |
| Swift | −5% cooldowns (all skills) | each skill you use takes 0.3 s off the others' cooldowns |
| Wide | +8% reach and size (all) | your skill hits slow for 1 s (20%) |
| Sure | +5 crit chance | +25% crit damage |
| Kindle | the gauge fills 15% faster | Dimension Step lands 25% harder |
| Echo | echoes repeat at 55% (not 40%) | an echo can echo once more |
| Ruin | +8% against elites and bosses | bosses below 30% take +20% |
| Sever | +5 most stacks | a fray never fades while the fight lasts |

### Mending
Three unwoven, unlocked threads of the same rarity (Common to Ancient), plus Skeins (`[20, 40, 80, 160, 320, 640]` by
rarity), make one random thread of the next rarity. Common + Common + Common becomes Uncommon, and so on, up to Ancient +
Ancient + Ancient becoming Immortal.

### The Step to 75
- Cap: 75 after *The Last Moment*. Seconds: `30 * (1 + 0.3 * lv)`, so 705 s at 75 (23.5×).
- Milestones:
  - **60, Afterstep:** for 4 s after a Step, your skills come back 50% faster.
  - **75, Twice:** the Step's cuts land twice (the second at 40%).

## Story

### Maps
| Map | Theme | Foes | Boss |
| --- | --- | --- | --- |
| The Seam | `seam` (new: Votum's last day held still; pale stone, frozen fire, ash in the air) | Stilled courtiers, Hourglass sentinels, Spindle Knights | the Clockless |
| The Last Moment | `seam` | none | Maelis, Thread-Bearer |

### Main story (ch2, after `l2_regent`)
| # | Quest | Giver | Goal | Beat |
| --- | --- | --- | --- | --- |
| 1 | The Door Won't Shut | Sorrel | the throne room's door (sign in the Unspun Throne) | It's open because part of you is on the other side |
| 2 | Through | Rowan | reach the Seam | The Hounds go together, or not at all |
| 3 | Held Still | Ilse | 18 Stilled courtiers | They're not dead; they're waiting for the next second |
| 4 | Every Moment at Once | Juni | the Clockless | It holds every moment until its tick |
| 5 | Patterns | Sorrel | weave the same kind onto two skills (a 2-pattern) | Technique has a shape |
| 6 | What the Fire Was | Thessaly | three held moments in the Seam (signs) | The officials, the sick child, the wish going wrong |
| 7 | Knights in the Seam | Corve | 10 Spindle Knights in the Seam | Maelis's last knights |
| 8 | The Last Moment | Rowan | Maelis, Thread-Bearer | You take your thread back. The queen, holding the moment by her own will. End of Act III |

### Side and repeatable
- **Mended** (Ilse): mend three threads into one.
- **Stopped Clocks** (Corve, repeatable): 25 Stilled, for Skeins and a thread.

### Lore it answers, and what it leaves open
- **Answers:**
  - what Maelis took: the Step;
  - why the wound won't close: the queen is holding the moment, and part of the hero is on the other side;
  - "she is still waiting": the queen.
- **Open for Act IV:**
  - can the queen be let go of, or brought through;
  - what's behind her (the thing that made the old gods, which Maelis wanted to drink from);
  - Maelis's fate (she falls into the held moment; is she held there now?).

## Status (built 2 Dec 2026, 1.11.0)

Everything above is in, with these changes found while building and testing it:
- **The Clockless rewinds:** for 1.5 s after each tick it starts nothing and takes +40% damage. Without it, the bots
  needed about 1.5× the Regent's time for 1.1× the health: the fight had too few openings. Health 12,500 (from 16,000).
- **Stolen Step timing:** the cuts land 0.3 s after time restarts (the same lead as any parry cue); a parry pressed in
  the last 0.35 s of the hold is kept and rises 0.12 s after the restart, centred on the landing. Each cut is 22
  (three land on a hero who stays still, about the weight of her Fivefold cross): at 52 they one-shot.
- **Lore kept consistent:** the queen in white and gold is not named, and how long ago Votum fell is not stated (the
  "forty years" are Lacuna's, the Quintaines' fall). Thessaly knows the story from the Drowned Archive's pages.
- **Bots:** a strong warrior with no knock-outs: the Clockless 86 s, Thread-Bearer 81 s (Regent 70 s); at Nightmare
  none either (Thread-Bearer 189 s, Regent 186 s; the Clockless longer for a bot that dashes from every mark).
- **Models:** the Clockless and the Hourglass Sentinel, Tripo run 46856455673 (240 credits).
- **Lore check (1.11.4):** Chapter 1's hero already gave the wish back (the Unwish), and the queen is Maren, the
  hero's mother. So Maren holds the last moment *without* the wish, by her own will (Maelis says so at the start of
  the Thread-Bearer fight). Before, it said "so nothing she loved could be taken", which meant the wish still held.
  Maelis's "My mother's floor" in the Pale Keep is now "A queen's floor": the keep is Maren's, not the Quintaines'.

### After release (1.11.1 to 1.11.7, the same evening)
- **The Clockless's hand on the floor** (1.11.3): it sweeps round once between ticks, so the tick can be seen coming.
  Its late still ring is held too (a ring of marks on the tick). The ash in the Seam's air hangs, barely moving.
- **Stickers for the Seneschal, Maelis (twice) and the Clockless** (1.11.3). A Nightmare win only counts (record,
  jobs) for a boss with a sticker, and Act II's bosses had none.
- **Casebook pages** for every Act II and III foe, and **boss lines** (1.11.4).
- **Boss scenes in the boss's room** (1.11.6). The four story bosses wait (state `waiting`) until a hero comes within
  9 m or strikes them, so their scene isn't read under attack. Arriving in the Seam and the Last Moment now plays
  its scene (they had no trigger).
- **V explains itself** (1.11.1, 1.11.5): a tap a second apart always surges (a rounding bug refused every other
  tap); out of a surge's reach, it says how far; before the gauge is full, how charged it is.
- **Footfalls** (1.11.2): built and tested for Act IV, not on any foe yet (docs/design/chapter-2-act-iv.md).
- **Step costs past 50** (1.11.7): 4% more a level, not 10%. To 75: 95,473 Skeins in all (50 to 75: 76,266), from
  209,699. Measured income for a strong hero in the Seam is about 6,000 Skeins an hour, mostly the repeatable *Stopped
  Clocks* (180 Skeins and an elite thread for 25 Stilled): about 3 hours to 50, then about 13 more to 75.

