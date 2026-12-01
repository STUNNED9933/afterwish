# Afterwish — the 1.9 endgame loop

Built 30 Nov to 1 Dec 2026 (1.9.0 to 1.9.12), in answer to "after beating bosses and getting end game gear, the game
feels too stale", plus emotes and League-style stickers unlocked on special difficulties.

## The loop, as a player sees it

- **Daily:** the first three Breach seals pay double Tearglass. During the Frostlight Festival there are also four
  daily jobs paid in lanterns.
- **Weekly (Monday 00:00 UTC):**
  - three featured Nightmare hunts, 40 Tearglass each;
  - two Breach twists;
  - the Weekly Echo, as before.
- **Endless:**
  - Breach levels, with no top (and the server leaderboard);
  - Tearwoven pieces;
  - the collection: stickers, titles, companions and glows.
- **Seasonal:** the Frostlight Festival, 1 Dec to 5 Jan, with its stall open a week after.

## Systems and where they live

| System | Code | Knobs |
|---|---|---|
| Emotes, stickers | `sim/emotes.js`, `ui/stickers.js`, `render/lend.js` | `STICKER_TIME`, `STICKER_GAP` |
| Nightmare bosses | `world.js` spawnCamp (`nmOn`), bossRewards | `CONFIG.NIGHTMARE` (hp 5, dmg 1.7, cunning +0.4, loot 2) |
| Unbound Breaches | `sim/breach.js`, `world.js` startEvent / stepBreach / sealBreach | `BREACH`, `breachScale`, `breachNeed`, `breachPay` |
| Power matching | `world.js` `breachMatch(atTier)` | `CONFIG.BREACH_REF` (ad 2500, hp 18000, follow 0.85; health uses x^2.25) |
| Warlord (every 10th level) | `defs.js` `breachlord` (Ondra's kit) | base hp 5200, +60 s on the timer, ×1.5 pay, a sure Tearwoven |
| Breach twists | `breach.js` `BREACH_TWISTS`, `TWIST` | from level 5 and 15 (`TWIST_AT`) |
| Tearwoven set | `items.js` `SETS.tearwoven`, `rollTearwoven` | 2: +8% AD, +10% crit damage; 4: +20% vs elites, bosses, Breach foes |
| Weekly hunts | `breach.js` `huntsFor`, `HUNT` | 3 a week, 40 Tearglass |
| Titles | `sim/titles.js` | each title's `ok(p)` |
| Companions | `sim/companions.js`, `render/pets.js` | `FETCH` (7 m) |
| Festival | `sim/festival.js` | `FESTIVAL` dates, `LANTERN`, `FEST_DAILY`, `FEST_SHOP` |
| Leaderboard | `game-server/accounts.mjs` `breachTop`, `net/shards.js` roster | top 10, rebuilt at most once a minute |
| See-through canopy | `render/biomes.js` `SEE`, `seeThrough` | radius 2.6 m |

## Why the power matching

An Eternal-10 hero (~67,000 attack) killed a 107-million-health Warlord in 3 seconds, and every Nightmare boss in
about 2. Damage grows much faster than the attack stat (crits, ranks and Eternal effects multiply), so health
follows attack to the 2.25 and damage follows health in a straight line. The reference is a hero just into
World Tier II, scaled up with each tier's enemies.

Lacuna keeps its own matching (`lacunaFoeScale`) and is never matched twice.

Bot results for an Eternal-10 warrior on World Tier V (`/tmp/story/blord.mjs`, `bnm.mjs`; bots parry 60%):

| Fight | Result |
|---|---|
| Breach level 9 | Captain down in about 15 s |
| Breach level 20 | Warlord fight about 35 s |
| Breach level 40 | Warlord fight about 53 s; the hero dropped to 6% health |
| Breach, fresh Tier II hero (no matching) | Levels 1 to 5 sealed; knocked out by the level 10 Warlord |
| Nightmare Warden | about 10 s |
| Nightmare Starfall Sanctum boss | about 23 s |

Real players should test these. Bots parry and drink potions mechanically.

## Not server-verified

XP and gear are still not server-verified. The Breach leaderboard is fed by online characters, which the server
simulates, but a one-time import from a browser could carry an inflated `breach.best`.

## Open, for Ko Ko

- Chapter 2, Act II: built in 1.10 (`chapter-2-act-ii.md`). Its Loom feeds back into Nightmare: Skeins and Threads
  from every Nightmare boss, and a longer Dimension Step ends Nightmare fights sooner.
- Whether Nightmare should also count for the Weekly Echo or the bounty board.
- The next season after the Frostlight Festival.
