# The opening (1.73)

Ko Ko, 10 December 2026: "this is a great time to talk about making an short opening scene for the game (think aqw) to
get players introduced to common key mechanics / tutorial for fresh players", and then: "You can do what you think will
be best. The opening goal is just to help new players get into the game easier."

## What Adventure Quest Worlds' opening is liked for (read for the why, nothing copied)

- It teaches only what the first ten minutes need: moving, fighting, using an item, and where to go next.
- It is short, and it can be skipped.
- The quest arrow is shown at once, and the scene ends by pulling the player out into the world.

## The scene

1. A cold open of four paintings already in the game: Asterfell, the Sanctum's star, the Husks, Haven in frost.
   "Nineteen years later." (Click or Esc moves on.)
2. Haven. **Follow**: walk to Bram (the Wishkin hops ahead and leads the way).
3. **Gift**: Bram gives you a Fine weapon named for him; equip it (Tab).
4. **Parry**: his practice golem's pale blows, three times (Space, as it flashes).
5. **Dodge**: its red stomp cannot be parried; walk out of the circle.
6. **Done**: Bram is pleased.
7. **Husk**: one gets through the fence. Right-click it; then Q; and a potion (1) when you are hurt.
8. **Rise**: it gets back up where it fell and stands there; Wren: "They always do. Don't hate them, love: they were
   (1.74.27: Bram says it now, and no longer that they were farmers once: a spoiler.) It is let go.
9. **Name**: the Wishkin, named by you.
10. **Wren** (offline only): her first quest; follow the glowing trail out.

## Rules

- Only a brand-new player (no saved heroes) sees it, once (`settings.openingSeen`). Skip at any time, top left.
- The fighting is in a copy of Haven (`openingWorld`); the real Haven stays safe.
- The `opening` command gives the Wishkin, its name and Bram's weapon in the real world: once a hero, only at level 5
  or less (`openingGrant`). Online, it is given on the server world when the hero arrives.
- Pip's side quest **Shapes in the Grass** needs the Wishkin.

## Built

- `src/sim/opening.js` (the sandbox, the golem's two lessons, the Husk, the grant), `src/ui/opening.js` (the steps and
  their words), `src/main.js` (where it starts and ends), `src/style.css` (`#opening`).
- `test/opening.test.mjs`.

## Four first mornings (2.33.0)

Ko Ko, 24 December 2026: a blacksmith teaching combat "should not say that u are better than he was (he's not even a
fighter)", and the classes "start in new places that the blacksmith is not at. that is for you to decide the opening
story of each class".

Each class begins with the person its own story (class-origins.md) begins with, in that person's place. The steps,
their order and what they give are one set of rules for all four; only the place, the teacher and the words differ.

| Class | Place (`OPENING_MAP`) | Teacher | What they can honestly teach |
| --- | --- | --- | --- |
| Warrior | The Dusk Gate | Bastian, who stands the gate | all of it: drill is his trade |
| Archer | Hobb's Net Yard | Hobb, a fisherman | when, not how: a float dips before a bite |
| Rogue | The Physic Garden | Odile, a healer | where to look: the shoulder moves before the arm |
| Mage | The Roll House Yard | Ines, the registrar | the count: eleven years of notes on one golem |

Two rules for every line said to the player, here and in quests:

1. Nobody speaks outside their trade. A smith can say what he has watched at the gate; he cannot rate a fighter
   against himself. A registrar can pass on a guard's instruction; she cannot explain what a guard's work is.
2. No tidy sayings and no unearned praise. People say what they did, what they saw and what they want next.

Continuity: someone the hero began with says so when they meet again (`greetBy` keyed on that class's `or_*` quests),
before the main story's line. Bastian is the long one: on the gate in the opening, "once a gate guard" in the keep.

Open: the four places share one look (a fenced yard). Their own scenery is art, not yet made.
