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
