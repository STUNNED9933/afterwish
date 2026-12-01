# Afterwish: Chapter 2, Act II, The Pale Keep

Designed and built overnight, 2 Dec 2026, from Ko Ko's brief. Act II should:
- unlock a way to level Dimension Step (V) until it does many times the hero's own damage (even 10x);
- add passives that enhance existing skills, in rarities up to Eternal;
- bring new flavours not yet in the game.

## What it adds, in one breath

The place in the glade "where the birds won't sing" (the hollow where the hero was found) shows a **keep of white
stone** at dusk. It's a piece of Votum, torn through with the hero, and it is the hero's own home. Inside are the **Unwoven**:
the court the wish still holds, made of white thread and coming apart. At the heart is **the Loom**, where the hero
remembers technique as **Threads** woven onto skills, and learns to **lengthen the Step**. The Unbound follow. Their
head is revealed: **Maelis Quintaine, the Regent of Ash**, last of Solenne's five-crowned house, who lost the throne
forty years ago (the watchtower empty for forty years). She wants the door the hero is, to drink from what lies
behind it, as the Granted once did. The old tragedy, starting again.

Lacuna's rule holds: nobody gets more magic. Threads are **technique remembered**, and the Step is the one thing
the hero carries that Lacuna doesn't have. Nothing in the names says "power".

## New flavours (not in the game before)

| Flavour | Where | What it does |
| --- | --- | --- |
| **Threads** | the Loom (gear window tab) | Passives woven onto a skill, Common to Eternal. Some change how a skill behaves (Echo, Kindle, Sever) instead of adding a number. |
| **Lengthening the Step** | the Loom | Dimension Step levels: seconds of your damage per Step, 30 to 480 (16x), plus milestones that change it. |
| **Tethers** | the Seneschal, the Regent | A thread binds you to its maker: it drains you and slows you until you stretch it to breaking (run far) or cut it with V. |
| **Unravelling floor** | the Seneschal, the Regent | The floor around you comes apart in a lattice: half the tiles burn, then the other half. Read the pattern and step between them. |
| **Gauge theft** | the Regent | A parryable blow that steals a quarter of your Dimension Step gauge if it lands. Parry it, and you take a quarter instead. |
| **The nameless door** | the Seneschal | He asks your name. You don't have one. When he kneels at the end, he names what you are. |

## Systems

### Lengthening the Step (Dimension Step levels)
- `p.stepLv` (0 to the cap), paid in **Skeins** (`p.skein`).
- Seconds of your measured boss damage per Step: `30 * (1 + 0.3 * lv)`. At 50 that's 480 s, 16x the base.
  - In a 3-minute Nightmare fight with about four Steps, that's roughly 10x your own damage.
- Nightmare health is still sized for the **base** Step (`nmStepRoom` uses `CONFIG.LIMIT.bossSecs`). So levels make
  runs **faster**: they never make bosses tougher, and never change the Eternal Essence a fight pays.
  - The leaderboard still rewards base damage, as Ko Ko wants.
- Cost: `round(15 * 1.1^lv)` Skeins (lv 1: 17, lv 25: 163, lv 49: 1,601; 17.5k to reach 50).
- Cap by story: 20 after the Seneschal, 50 after the Regent. Later acts raise it.
- Milestones:
  - 10: the gauge fills 25% faster.
  - 20: reach 18 m and up to 16 foes.
  - 30: a boss stays held for 1.5 s after the Step.
  - 40: the gauge fills 25% faster again.
  - 50: the Step reaches every foe within 30 m, no cap.

### Threads
- A thread: `{ id, k, r, v }`:
  - `k` is its kind and `r` its rarity, 0 to 7 (the gear rarities, Common to Eternal);
  - `v` is its roll, 0.85 to 1.15;
  - an Eternal thread also has `k2`, a second kind.
- Woven per skill, Q W E R: `p.woven = { q: [ids], ... }`. Each skill has 1 socket when the Loom opens (after the
  Seneschal), 2 after Ink in the Water, and 3 after the Regent.
- Kinds (values by rarity, before the roll):

| Kind | From | Effect | Common → Eternal |
| --- | --- | --- | --- |
| Keen | Common | this skill's damage | +6% → +40% |
| Swift | Common | this skill's cooldown | −3% → −15% |
| Wide | Common | this skill's reach and size | +5% → +30% |
| Sure | Common | this skill's crit chance (added) | +3 → +20 |
| Kindle | Rare | Dimension Step gauge from this skill's hits | +10% → +60% |
| Echo | Epic | a hit repeats at 40% half a second later, this often | 10% → 28% |
| Ruin | Mythic | this skill against bosses and elites | +15% → +36% |
| Sever | Immortal | each hit frays a boss: +2% damage from you a stack, up to 10 (Eternal 15) | stacks |

- Drops:
  - Act II's foes (Unwoven, ink-wraiths, Spindle Knights);
  - its bosses (Rare and up; Immortal 4% from the Seneschal, 15% from the Regent; Eternal 2% from the Regent);
  - Nightmare bosses once the Loom is open: 35% chance, Epic and up, 5% Immortal, 0.6% Eternal.
- **Unravel** a thread you won't use, into Skeins: 5, 10, 20, 40, 80, 160, 320 and 640 by rarity. Threads you don't keep
  lengthen the Step.

### Skeins
From Act II foes (1 to 3, 30%), Act II bosses (80, the Regent 200), Nightmare bosses (60) and the repeatable
*Loose Threads* (150), and from unravelling threads.

## Story

### Maps
| Map | Theme | Foes | Boss |
| --- | --- | --- | --- |
| The Pale Keep | `pale` (new: white stone at dusk, violet and gold) | Unwoven, Unwoven courtiers, Spindle Knights (once the Unbound follow) | the Seneschal |
| The Drowned Archive | `drowned` | ink-wraiths, drowned clerks | none |
| The Unspun Throne | `pale` | none | Maelis, the Regent of Ash |

### Main story (ch2, after `l_letter`)
| # | Quest | Giver | Goal | Beat |
| --- | --- | --- | --- | --- |
| 1 | Where the Birds Won't Sing | Sorrel | the hollow in the glade, at dusk (sign) | A keep of white stone flickers into being. "I know this door." |
| 2 | The Keep That Isn't There | Sorrel | reach the Pale Keep | The halls, the smell of the fire from the cloth |
| 3 | What Comes Apart | Juni | 16 Unwoven | They are people, or were. They're not angry, only unravelling |
| 4 | No Name at the Door | Rowan | the Seneschal | He asks your name. He kneels: "Highness." The Loom wakes |
| 5 | The Loom | Sorrel | weave a thread | Technique remembered, not power. The Step can be lengthened |
| 6 | The Drowned Archive | Thessaly | three records in the Archive | The five-crowned house; the Regent; "the door will be a child" |
| 7 | Ink in the Water | Corve | 14 of the Archive's ink-wraiths | Someone's been reading the same books. A second socket |
| 8 | They Followed Us In | Rowan | 8 Spindle Knights in the Pale Keep | The Unbound came through behind the Hounds |
| 9 | The Regent of Ash | Thessaly | Maelis at the Unspun Throne | She escapes with a thread of you. End of Act II. A third socket |

### Side stories
- **Sorrel's Library** (Sorrel): three books in the Archive (signs).
- **The Last Dance** (Juni): the Unwoven dancers in the Pale Keep's hall (sign). A small kindness.
- **Loose Threads** (Corve, repeatable): 25 Unwoven, for Skeins and a thread.

### Lore it answers, and what it leaves open
- **Answers:**
  - the white cloth and the keep of white stone are the hero's home in Votum;
  - "where the birds won't sing" is where the keep comes through;
  - the crown under the Unbound's mark is the Quintaine house.
- **Leaves open (for Act III):**
  - what Maelis took (a thread of the hero);
  - whether the wound can close;
  - what the Seneschal meant by "she is still waiting".

## Status (built 2 Dec 2026, 1.10.0)

Everything above is in the game:
- `src/sim/loom.js`: Step levels, Threads, drops and cleaning;
- `src/ui/loom.js`: the Loom tab;
- `world.js`: loomUnlocks, loomLengthen, loomWeave, giveThread, loomDrops, stepTether, the lattice and gauge theft;
- `defs.js`, `maps.js` and `story.js`: the content;
- `songs.js` (`pale`).

Bot fights, an Eternal-10 warrior parrying 60% of blows: the Seneschal in about 113 s and Maelis in about 144 s,
neither knocking the bot out. Every new trick fired (tethers cut with V, lattices, a gauge stolen and one won back).

Models:
- the Seneschal is the Herald's body in white and violet;
- Maelis has a roster entry (`l_maelis`) for her own Tripo model, and wears Vesper's frame in grey and ember until it's made.
