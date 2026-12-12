# The one conversion: dry run on six example heroes

Rebirth removed; Wishborne and Beyond levels become real levels 101 to 200. This is the report of
`node tools/convert/dryrun.mjs` (the plan is `src/sim/convert200.js`). **Nothing in the game uses either, and no save
has been changed.** The six heroes are made up, from a first life to the most a hero can have, to show the range.

To see it for the real heroes on the server, Ko Ko can run, on the server:
`node tools/convert/dryrun.mjs /var/lib/afterwish --md report.md`. It reads `chars/*.json` only (never
`accounts.json`), writes only the report, and numbers the heroes instead of naming accounts.

| Hero | Level today | Becomes | Stat points | Rebirths | Loses | Starborn Legacy | Keeps | Combat Power |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| A first life, level 62 | 62 | 62 (no change) |  |  |  |  |  | 26,372 to 26,372 (+0%) |
| Level 100, never reborn, Wishborne 40 | 100, Wishborne 40 | 102 (from Wishborne levels) | 2, worth 40 Wish points (had 40) |  |  |  |  | 79,852 to 82,327 (+3%) |
| Reborn once: Starborn 10, Wishborne 180 | 100, Wishborne 180 | 109 (from Wishborne levels) | 9, worth 180 Wish points (had 180) | 1 | Starborn +20% damage and health; +50% EXP; 20 Ember; 3 unspent Starmarks | 200 Sand, 1 Ward, 0 Favours, 5 worn pieces to +10 | 8 bag slots; 210 Echo Essence (150 refunded) | 377,310 to 462,987 (+23%) |
| Reborn 4 times: Starborn 50, Wishborne 700, Beyond 35 | 100, Wishborne 700, Beyond 35 | 135 (from Beyond levels) | 35, worth 700 Wish points (had 700) | 4 | Starborn +100% damage and health; +150% EXP; +100% gold; 24% better drops; 85 Ember; 12 unspent Starmarks | 1,000 Sand, 5 Wards, 2 Favours, 5 worn pieces to +10 | 24 bag slots; the Deep to Depth 7; 400 Echo Essence | 1,724,050 to 1,568,417 (−9%) |
| A veteran: every perk at its cap, Wishborne 1,000, Beyond 100 | 100, Wishborne 1,000, Beyond 100 | 200 (from Beyond levels) | 100, worth 2,000 Wish points (had 1,000) | 10 | Starborn +200% damage and health; +300% EXP; +300% gold; 48% better drops; 160 Ember; New Game+ 3 | 2,000 Sand, 10 Wards, 4 Favours, 5 worn pieces to +10 | 48 bag slots; the Deep to Depth 10; 2,500 Echo Essence | 10,144,838 to 15,175,861 (+50%) |
| The most there is: Fourth Job, Wishborne 2,000, Beyond 100, gear +10 | 100, Wishborne 2,000, Beyond 100 | 200 (from Beyond levels) | 100, worth 2,000 Wish points (had 2,000) | 12 | Starborn +200% damage and health; +300% EXP; +300% gold; 48% better drops; 200 Ember; 40 unspent Starmarks | 2,000 Sand, 10 Wards, 4 Favours | 48 bag slots; the Deep to Depth 10; 6,000 Echo Essence | 13,976,503 to 11,388,218 (−19%) |

6 heroes: 5 would change level, 4 have been reborn. By Combat Power as today's game counts it: 2 weaker, 3 stronger, 1 the same.
1 would have more stat points than the Wish points they earned, because their Beyond levels are ahead of their Wishborne levels (a level's stat point comes with the level, however the level was reached).
Combat Power here is before levels 101 to 200 add anything (they are not built): it weighs rebirth going, the Legacy's +10 gear, and Wish points re-counted as stat points (20 Wish points each).
