# Level 200: the conversion dry run (13 December 2026)

Six made-up heroes, from a first life to the most a hero can have today. "Before" is the save in the live game (1.106.0); "after" is the same save as the `level200` branch loads it.

| Hero | Level today | Becomes | Hyper Stat points | Rebirths | Loses | Starborn Legacy | Keeps | Combat Power | Crit, haste |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| A first life, level 62 | 62 | 62 (no change) |  |  |  |  |  | 27,699 to 21,802 (−21%) | 56% to 24%; 151 to 94 |
| Level 100, never reborn, Wishborne 40 | 100, Wishborne 40 | 102 (from Wishborne levels) | 20 (to spend; Wish points were 40) |  |  |  |  | 84,501 to 52,638 (−38%) | 71% to 30%; 309 to 202 |
| Reborn once: Starborn 10, Wishborne 180 | 100, Wishborne 180 | 109 (from Wishborne levels) | 90 (to spend; Wish points were 180) | 1 | Starborn +20% damage and health; +50% EXP; 20 Ember; 3 unspent Starmarks | 200 Sand, 1 Ward, 0 Favours, 5 worn pieces to +10 | 8 bag slots; 210 Echo Essence (150 refunded) | 412,894 to 249,910 (−39%) | 131% to 48%; 526 to 227 |
| Reborn 4 times: Starborn 50, Wishborne 700, Beyond 35 | 100, Wishborne 700, Beyond 35 | 135 (from Beyond levels) | 380 (to spend; Wish points were 700) | 4 | Starborn +100% damage and health; +150% EXP; +100% gold; 24% better drops; 85 Ember; 12 unspent Starmarks | 1,000 Sand, 5 Wards, 2 Favours, 5 worn pieces to +10 | 24 bag slots; the Deep to Depth 7; 400 Echo Essence | 1,899,069 to 308,364 (−84%) | 157% to 67%; 570 to 217 |
| A veteran: every perk at its cap, Wishborne 1,000, Beyond 100 | 100, Wishborne 1,000, Beyond 100 | 200 (from Beyond levels) | 1,400 (to spend; Wish points were 1,000) | 10 | Starborn +200% damage and health; +300% EXP; +300% gold; 48% better drops; 160 Ember; New Game+ 3 | 2,000 Sand, 10 Wards, 4 Favours, 5 worn pieces to +10 | 48 bag slots; the Deep to Depth 10; 2,500 Echo Essence | 11,366,495 to 675,816 (−94%) | 173% to 73%; 735 to 273 |
| The most there is: Fourth Job, Wishborne 2,000, Beyond 100, gear +10 | 100, Wishborne 2,000, Beyond 100 | 200 (from Beyond levels) | 1,400 (to spend; Wish points were 2,000) | 12 | Starborn +200% damage and health; +300% EXP; +300% gold; 48% better drops; 200 Ember; 40 unspent Starmarks | 2,000 Sand, 10 Wards, 4 Favours | 48 bag slots; the Deep to Depth 10; 6,000 Echo Essence | 15,384,536 to 554,294 (−96%) | 181% to 73%; 783 to 288 |

6 heroes: 5 would change level, 4 have been reborn. By Combat Power: 6 weaker, 0 stronger, 0 the same.

"Before" is the save in the live game; "after" is the same save as the level-200 build loads it (converted as it loads): its new levels, the base stats they add and their Hyper Stat points (spent as an ordinary player might: the cheapest next point among Crit Rate, Crit Damage, Boss Damage, Damage, Attack, then Health), the gear's new numbers (Crit Chance and Ability Haste toned down and no longer raised by upgrades, Attack and Spell Power up), and no rebirth perks. Combat Power is the game's own measure; a hero's real damage depends on how it plays.

Made by `node tools/convert/dryrun.mjs --live <a checkout of main> --md report.md`. It reads saves and changes none. Run on the server data folder it would read `chars/*.json` only.
