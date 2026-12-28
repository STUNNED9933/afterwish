# The Sharpshooter, reworked around her dragon (28 December 2026: being built)

Ko Ko, 28 December, 19:35, from a friend who mains her: "it is one of the weaker designs now, not making use of the dragon and not good enough dragon attacks. bossing form is also hard to trigger for mobbing. overall i think could use major rework."

Ko Ko, 28 December, 20:07, on the proposal: "I don't want the player to become a dragon (too much like fire mage), it should be a companion that fight along sider her." So she keeps her own body in Dragonsight too (no form model): the dragon is what grows.

## What is wrong, read from the code

- The dragon is one key of thirteen (Circling Wyrm, D): there for 6 seconds in every 10. Every other skill already has a dragon's answer (`chains.js` REACTIONS), and each needs the dragon to be circling that very enemy, so most of them are never seen.
- Dragonsight wakes at three Wyrmmarks on ONE enemy (`addWyrmmark`). In a pack every arrow marks somebody else, and they die with one or two. On a boss it is easy; in a field it hardly happens.
- In the form, the best key is one straight line drawn for up to five seconds. That is a boss's skill.

## The rework

1. **The dragon never leaves.** It rides at her shoulder and goes for whatever her last arrow struck. No key to call it, no time to run out.
2. **An arrow is an order.** Every skill is two halves, hers and the dragon's:

   | Key | She | The dragon |
   | --- | --- | --- |
   | Q Ricochet | the arrow glances from one to the next | chases it, through everyone it touched |
   | W Steady Breath | the flare | breathes a cone of fire over it, and marks them |
   | A Piercing Shot | the flat arrow | flies the line behind it, and the ground burns |
   | Zipline | the rope | carries her, and rakes what is under the rope |
   | D, new: **Strafe** | draws a line with the cursor | flies it breathing fire, wide: the key for packs |
   | F Skyfall | the arrow into the sky | comes down with it |
   | G Long Draw | holds the bow | circles the one she aims at, biting faster the longer she holds |
   | R Deadeye | the great shot | rides it |

3. **Hunger, in place of three marks on one enemy.** One bar. Every enemy the dragon strikes fills it, so a pack fills it fast and a boss at today's pace. Full, R wakes Dragonsight when SHE chooses. Wyrmmarks stay, as what the dragon bites harder.
4. **Dragonsight for both jobs.** The dragon is full grown. Q is a pass of fire across the whole screen, for packs; R stays the drawn shot, for bosses.
5. **The dragon you tamed matters.** Which one is at her shoulder changes its fire (the Roost's effects, which now show in every skill).

Not the whale again: the whale fights by itself and mends. The dragon does nothing until she shoots.

## Kept

Her names, her levels, her Roost and every tamed wyrm; the damage of the whole kit as the ledger has it (`tools/ledger.mjs`), in packs as well as on bosses; Steady Breath's timing; the Wyrmshot's five stages.

## Checks it ships with

Dragonsight's wait in a pack and on a boss (`tools/kitaudit.mjs`: today against after); every skill's dragon half is seen and strikes what it shows (`tools/indicators.mjs`); damage within her band; a lesson for the dragon, and one for Hunger.
