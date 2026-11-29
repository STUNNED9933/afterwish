# Linking Eternal gear into Lacuna, and feeding it from there (proposal)

Status: **proposal, not built.** Written 30 Nov 2026 (1.5.1) from Ko Ko's note: "Eventually I would like players to
link their eternal gear to the second world at the end of this story, as well as feed them using the gear from this
world... an alternative way to earn eternal gear or food for eternal gear in Lacuna rather than just farming in the
first world (takes away the bad feeling of losing old hard worked gear in first world)."

It changes one decision in `chapter-2.md` ("Eternal gear stays behind; large buffs instead"), so it waits for a yes.

## What the player gets

1. **The Link opens fully at the end of Lacuna's story arc** (the last chapter of the hero getting his memories
   back, not Act I). A scene: the white keep, the gold thread on a white sleeve ("Keep it safe. Whatever happens,
   keep it"), and the hero's Eternal pieces appear in his hands, smaller, as he is.
2. From then on **each Eternal piece can be worn in Lacuna** in the slot it fills there (weapon, helm, chest, boots,
   charm), at its own Eternal level, as a "Remembered" grade above Unforgotten. Worn there, it stops counting toward
   the Link buff (so nothing is counted twice).
3. **Feeding.** Lacuna gear can be fed to an Eternal piece instead of salvaged: its grade and item level become
   Eternal XP for that piece, the same XP whichever world the piece is in. Uniques and Named keepsakes cannot be fed
   (they are the story's). A full bag of Fabled pieces is worth about a first-world night's farming at the same
   level, so neither world is the only way.
4. **Both worlds see the same piece.** Feeding in Lacuna levels the piece you wear in the first world, and the
   other way round.

## How it would work

- Eternal pieces live in the first world's save (and on the account, server-side). Lacuna asks the server for them
  (`linkFrom: 'account'` already does this for the Link buff) and shows them in its gear panel, marked Remembered.
- **Feeding is a server action** (`feed { piece, items[] }`): the server checks the items are in the account's
  Lacuna bag, removes them, and adds XP to the Eternal piece. Offline (no account), feeding works on the browser's
  own saves, as gear does now.
- The Lacuna sim reads a worn Eternal piece as an item of grade 7 with its Eternal level as item level, so no new
  rules are needed in `sim.js` beyond the grade.

## Open questions for Ko Ko

1. Where does "the end of this story" fall: the end of the memory arc (all Memories back, level 60), or a later
   act?
2. Should a worn Eternal piece keep its first-world passive (its keystone or unique effect) in Lacuna, or only its
   stats? (Keeping passives is more exciting; some would need Lacuna versions.)
3. Feeding rate: is "a bag of Fabled about equals a night in the first world" right, or should Lacuna be the slower
   way?

## Before this can ship

XP and gear are **not fully server-verified** yet in Lacuna (the browser reports them). Feeding Eternal gear from
Lacuna would make that matter for the first world too, so the server needs to own Lacuna drops (or at least check
them) first.
