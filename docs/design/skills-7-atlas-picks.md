# The Skill Atlas: what is taken for each subclass

Ko Ko, 9 December 2026 (11:22), with `Afterwish_Skill_Atlas_Index.csv` (220 skills from other games, ranked, each with
tags and an idea for Afterwish): "please take a look at these listed skills, and implement the best ones for every
subclass. If no good options exists you can find your own. Make sure that all skills in a sub-class have good synergy
or chain effects with other skills and are unique with different gameplay." And at 11:10: "every non-ultimate skill
(active or passive) should feel equally valuable but unique at the same time. No fluff skills."

What I read: every one of the 220 rows by its name, source, tags, build effort and Afterwish idea. Not the long
columns (why it works, chain idea, limit) except for the ones picked below, and not the .docx (the same atlas set
out in full). The atlas's own ideas are all written for the dragon archer; the mechanics underneath are general, and
that is what is taken: never a name, a look or a number from the source game (the names below are ours).

How a pick is used: it replaces the weakest thing in a kit (a number passive first: there are 36, three a subclass,
each "+6% damage" or "+10 haste"), and it must touch the kit's primer or one of its reactions
(skills-6-chain-reactions.md), so every kit ends as one machine. Atlas rank in brackets.

| Subclass | Its primer | Picks (what they become) |
| --- | --- | --- |
| Berserker | Bleeding | **Bloodlust**, built (1.57): a kill quickens you 8% (5 times) and its blood leaps to the nearest enemy [68 on-death spread, 144 kill-through]. Blood Debt: the damage you take in Battle Trance is banked and paid out by Send Off [171 damage bank, 75 deferred]. Red Harvest: every bleed on the field pays out at once on R [2 manual detonation]. |
| Bulwark | Taunted | Oathline: Shield Toss tethers the first enemy to the second it strikes; they are pulled together [15 two-target link]. Bastion: Brace's wall stores what it stops and releases it as a shove [115 stored prevention, 72 absorption]. Ward: attacking a taunted enemy shields allies against that enemy [82]. |
| Samurai | Open Wounds | Ledger: Quiet Sheath checks wounds for a bonus without closing them when used early, closes them when held [101 bank and risk, 145]. Four Winds: cuts from four sides of an elite open a stance [156 directional objectives]. Afterimage: Sheathed Cut leaves a still image that repeats the next cut [104 echo origin]. |
| Sharpshooter | Circling Wyrm | Dragon Prism: a slow orb that takes the next arrow's effect and bursts it over an area [1]. Wyrm Lens: an arrow through the wyrm gains its family's property [5 transformer]. Wyrm commands [27 origin, 64]: Deadeye may be loosed from the wyrm's place. Hoard [143]: the wyrm returns Focus from what it bites. |
| Windrunner | Windswept (new, from Headwind) | Runway: crossing your own Slipstream gives back part of Evasive Roll [28 cooldown terrain]. Running Draw: distance run charges the next shot [129]. Scattered Feathers: Crosswind drops feathers that refund a roll each [44]. Wingbeat: three casts in time earn a refund [45 rhythm]. |
| Grovekeeper | Rooted | Living Stakes: spirits' roots connect into snare lines [33 tripwires, 138]. Hearth Seed: a spirit's aura can be broken early into a snare [32, 70 early conversion]. Bloom: enemies that die rooted leave a slowing bloom [67]. Sap Tether: shares healing between her and a spirit [58]. |
| Assassin | Hushed / Open | Trailshot: spending a mark is a short dash and a refund [135 mark reset]. Debt: a short mark stores a share of her damage for Death's Cross [171]. False Shadows: hide and come out of one of three shadows [195]. Close Hunt: her knives prefer a lone target [186]. |
| Shadowdancer | Hanging Blades | Thorned Rose: three blades cross at one sweet spot [191]. Echo: her shade repeats one skill from where it stands [104, 127 borrowed perch]. Exchange: swap places with her shade [76]. Ring: after several hits a blade ring refunds per enemy [56]. |
| Corsair | Hooked / Chained | Powder Casks: shots plant casks that set each other off [14]. Per-shot choice: each of three shots pushes, pulls or strikes [80]. Stolen Trick: copy one tagged enemy attack for one use [49, later]. Skipstone: a bounced shot stuns longer [157]. |
| Pyromancer | Burning (built, 1.56) | Living Ember: a burning enemy passes a weaker burn when its own runs out [17]. Twin Embers: a second cinder on the same enemy sets the first off early [18]. Kindling Grammar: at 3 burns the next different skill bursts [21, built as her reactions]. Fed Flame: absorbing a shot in Phoenix feeds the next skill [57]. |
| Frostbinder | Hoarfrost (built, 1.56) | Shatterbed: brittle ice on the ground bursts under enemies moved across it [61]. Held Breath: freeze a small area so the next shot is sure [132]. Winter Perch: a shelter of ice that blocks shots [152]. Brittle Nerves: hits on a frozen enemy stagger it [20]. |
| Ley Mage | Ley Mark (built, 1.57) | **Ley Mark**, built: the Lance marks, her other skills strike it 15% harder and set off Prism, Resonance, Crosscurrent, Convergence [3 linked targets, 15, 71 echo]. Folded Lines: a second Circle links to the first as a gate [124 paired endpoints]. Stormflight: Ley Walk costs by distance [176]. Twin Quarry: Ley Tether copies one mark to its other end [3]. |

Not taken, and why: anything whose point is team information or map structures (scouting, towers, revival: about 40
rows), which this game has no use for yet; anything that needs a second body to steer (ranks 50, 91, 107: very high
effort, and P1 says one hero under your hand must feel right first); time rewind (117, 178: unreadable online).

Order: passives first (they are the "fluff" Ko Ko named), a subclass at a time, three a release, each with its tests
and a bench check so nobody is lowered and the weak are raised: Windrunner, Samurai, Bulwark; then Grovekeeper,
Assassin, Shadowdancer; then Corsair and the remaining picks above.

## Where this stands (1.62)

Built: a chain reaction set for all twelve kits, and all thirty-six passives as rules (the table above was the
plan; what was built is in the README's 1.56 to 1.62 notes and `src/sim/chains.js`). Several picks became passives
or reactions under other names: Close Hunt is Keen Edge, Brittle Nerves is Brittle, the Bulwark's Bastion is Dawn's
Weight, Scattered Feathers and Runway became Tailwind and Gale Heart.

Not built yet, in the order I would take them: Powder Casks (Corsair), Blood Debt paid by Send Off (Berserker),
Afterimage (Samurai), Folded Lines (Ley Mage), Echo and Exchange with her shade (Shadowdancer), Living Stakes
(Grovekeeper), Winter Perch (Frostbinder), False Shadows (Assassin), Dragon Prism and Wyrm Lens (Sharpshooter).
These are new active mechanics, not replacements: each needs a slot or a rework of a skill, which is Ko Ko's call.

## (1.67) Three built as reworks

Ko Ko (9 December 2026, 23:29): "you can begin on the reworked skill too". Built into skills the kits already had
(`src/sim/reworks.js`): Blood Debt (Battle Trance banks, Send Off pays), Afterimage (Sheathed Cut leaves an image
that repeats the next skill's cut), Powder Casks (Flintlock Shot plants, the third sets them off). Still open, in
order: Folded Lines, Echo and Exchange, Living Stakes, Winter Perch, False Shadows, Dragon Prism and Wyrm Lens.
