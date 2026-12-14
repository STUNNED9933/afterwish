# Going live: the dry run of every conversion together (14 December 2026)

This is `node tools/convert/dryrun.mjs --live <checkout of main>` on the six made-up heroes, against the build on
`level200` (which now holds gear-rework and skills-rework). **No save has been changed.** Nothing is converted until
Ko Ko has read this and said yes; then the build goes to `main`, and each hero is converted as it is next loaded.

What converts as a hero loads:
- **Levels** (src/sim/convert200.js): rebirth goes; Wishborne and Beyond levels become real levels 101 to 200, with
  their Hyper Stat points; the Starborn Legacy (Sand, Wards, Favours, worn pieces to +10) is handed over.
- **Gear** (src/sim/gear.js convertOld): every piece becomes the same slot of the tier at or below its item level,
  keeping its +N; its flames are made from its old stats and its colour follows. Immortal effects, set effects,
  Eternal passives and non-stat Potential lines go.
- **Skills** (src/sim/skilltree.js): every skill point given back once, to spend again on the page by job (Auto Assign
  does it as a player pressing it every level would). The subclass is kept.
- **Auto-scrap** is switched off once ("nothing scraps itself away"). **Crafting** opens for the tiers of every boss
  the hero has beaten.

The table weighs each hero two ways: **boss damage a second** (60 seconds against a boss that stands still, every skill
pressed as it comes back: the fair measure between the two games) and Combat Power (kept for reference; the old one
counted crit and haste that piled up late, so it is not a fair measure now).

| Hero | Level today | Becomes | Hyper Stat points | Rebirths | Loses | Starborn Legacy | Keeps | Boss damage a second | Also | Combat Power | Crit, haste |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| A first life, level 62 | 62 | 62 (no change) |  |  |  |  |  | 14,980 to 20,206 (+35%) |  | 27,699 to 38,281 (+38%) | 56% to 3%; 151 to 0 |
| Level 100, never reborn, Wishborne 40 | 100, Wishborne 40 | 102 (from Wishborne levels) | 20 (to spend; Wish points were 40) |  |  |  |  | 108,853 to 378,912 (+248%) |  | 84,501 to 123,773 (+46%) | 71% to 8%; 309 to 0 |
| Reborn once: Starborn 10, Wishborne 180 | 100, Wishborne 180 | 109 (from Wishborne levels) | 90 (to spend; Wish points were 180) | 1 | Starborn +20% damage and health; +50% EXP; 20 Ember; 3 unspent Starmarks | 200 Sand, 1 Ward, 0 Favours, 5 worn pieces to +10 | 8 bag slots; 210 Echo Essence (150 refunded) | 682,179 to 1,127,550 (+65%) |  | 412,894 to 407,283 (−1%) | 131% to 11%; 526 to 0 |
| Reborn 4 times: Starborn 50, Wishborne 700, Beyond 35 | 100, Wishborne 700, Beyond 35 | 135 (from Beyond levels) | 380 (to spend; Wish points were 700) | 4 | Starborn +100% damage and health; +150% EXP; +100% gold; 24% better drops; 85 Ember; 12 unspent Starmarks | 1,000 Sand, 5 Wards, 2 Favours, 5 worn pieces to +10 | 24 bag slots; the Deep to Depth 7; 400 Echo Essence | 1,584,870 to 959,073 (−39%) |  | 1,899,069 to 793,800 (−58%) | 157% to 51%; 570 to 0 |
| A veteran: every perk at its cap, Wishborne 1,000, Beyond 100 | 100, Wishborne 1,000, Beyond 100 | 200 (from Beyond levels) | 1,400 (to spend; Wish points were 1,000) | 10 | Starborn +200% damage and health; +300% EXP; +300% gold; 48% better drops; 160 Ember; New Game+ 3 | 2,000 Sand, 10 Wards, 4 Favours, 5 worn pieces to +10 | 48 bag slots; the Deep to Depth 10; 2,500 Echo Essence | 4,680,393 to 5,904,701 (+26%) |  | 11,366,495 to 5,394,387 (−53%) | 173% to 26%; 735 to 0 |
| The most there is: Fourth Job, Wishborne 2,000, Beyond 100, gear +10 | 100, Wishborne 2,000, Beyond 100 | 200 (from Beyond levels) | 1,400 (to spend; Wish points were 2,000) | 12 | Starborn +200% damage and health; +300% EXP; +300% gold; 48% better drops; 200 Ember; 40 unspent Starmarks | 2,000 Sand, 10 Wards, 4 Favours | 48 bag slots; the Deep to Depth 10; 6,000 Echo Essence | 16,035,495 to 4,959,666 (−69%) |  | 15,384,536 to 4,139,313 (−73%) | 181% to 26%; 783 to 0 |

6 heroes: 5 would change level, 4 have been reborn. By boss damage (60 s, within 5%): 2 weaker, 4 stronger, 0 the same. By Combat Power: 4 weaker, 2 stronger, 0 the same.

"Before" is the save in the live game; "after" is the same save as the level-200 build loads it (converted as it loads): its new levels, the base stats they add and their Hyper Stat points (spent as an ordinary player might: the cheapest next point among Crit Rate, Crit Damage, Boss Damage, Damage, Attack, then Health), the gear's new numbers (Crit Chance and Ability Haste toned down and no longer raised by upgrades, Attack and Spell Power up), and no rebirth perks. Combat Power is the game's own measure; a hero's real damage depends on how it plays.

## What it says, and the call to make

- A hero who was never reborn comes out stronger (levels 101 to 200 and Hyper Stats are new power for them).
- A hero whose strength was mostly rebirth (Starborn +100% to +200% damage and health) comes out weaker: the most
  there is, about a third of the damage it dealt. Those perks were the old way past 100; the new way is the levels to
  200, Hyper Stats and the new gear, which these heroes now have to climb.
- Ko Ko to choose before anything goes live:
  1. **As it stands** (the numbers above).
  2. **A lift**: anyone who would deal less than before gets, once, gold, Sand, Starfire and Boss Coins in proportion
     to what they lose, to rebuild with (it does not give the damage back at once).
  3. **A floor**: anyone who would deal less than before keeps a fading "Starborn Echo" (+damage that halves every
     two weeks) until they have climbed back.
- To see it for the real heroes, on the server: `node tools/convert/dryrun.mjs /var/lib/afterwish --live <main>
  --md report.md` (reads chars/*.json only; numbers the heroes, names no account).
