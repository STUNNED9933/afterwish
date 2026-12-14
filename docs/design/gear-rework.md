# Gear rework: gear by level, flames for rarity, gear from bosses

Ko Ko, 14 Dec 2026 (two rounds of answers, 09:30 and 09:58). This is built on the `level200` branch. Nothing goes live, and no save is converted, until he has seen the dry-run report and said yes. He asked me to go until the build is ready to be live, without rushing, with proper bug tests and balance checks. Where something is unclear, MapleStory is the reference. Where it still isn't clear, ask him.

## Ko Ko's words

- "currently immortal gear is harder to obtain, but every lower rarity items feel extremely weak by comparison ... can we make the gear differentiated by level requirement. Each gear in our expanded pool will have a fixed level to equip requirement, with a set bonus that provides substantial strength."
- "Passives are also hard to manage so we can follow maplestory's route of only giving stats rather than unique bonuses (this will mean eternity passives will be removed but we can compensate with special abilities ... like maplestory's liberated weapons)"
- On an Everblade showing +9840% Attack Speed, +6561% Crit Chance and +15736 Ability Haste: "these numbers are way way too much compared to maplestory, especially crit rate and ability haste. Can you have a base stat, that grows with levels for eternal (after being fed more). I also want to add flames to my weapons which can determine the new rarity (new direction). ... refer to maplestory and how they balance every gear from the starting gear to the end game arcaneshade set or the newest gear."
- Gear mostly from bosses, quests, crafting and shops (some shops trade for the top gear like the Arcane set). Revamp auto-scrap so the bag fills less often.
- Bosses get a difficulty choice, made in a safe room before the boss where small enemies can't hit you. Harder means much harder with better drops, like Normal Zakum and Chaos Zakum.
- His earlier picks:
  - eleven tiers;
  - Eternal passives, Immortal unique effects and subclass set effects all removed;
  - saves converted, keeping +N, shown in a dry run first.

## Round 3 (Ko Ko, 14 Dec, about 10:35), which overrides anything below that disagrees

**Farming is for EXP only.**
- Rare field events give an EXP boost and replace the current world events, which "do not really feel great":
  - **runes**, touched for a timed EXP buff;
  - **portals** to a short bonus challenge, like MapleStory's bounty portals.
- Chests are removed, or give less. No more Immortal shards from them.
- Gear becomes much harder to get, so every piece feels valuable.

**Low gear stays useful.**
- Many new early-game pieces fit every class.
- They can go to an **account storage**, to pass to your other characters while they level and learn a new class. Later, they can be sold on an **auction**.
- So the bag holds what you keep, and nothing scraps itself away.

**Immortal shards are not combined in the bag.** They are spent at specific NPCs.

**Crit rate:**
- "As difficult to get crit rate as in maplestory."
- Thief classes (the Rogue) get a small amount of their own. Other classes get none free, and more power budget instead.
- Crit also comes from set bonuses, Potentials and part of Hyper Stats.
- In MapleStory, class passives and buffs give 0 to 15% for most jobs (more for a few), and gear, Hyper Stats and the Union make up the rest. 100% is endgame.

**Ability haste is removed.**
- In its place is a chance to reset a skill's cooldown when you use it.
- Base cooldowns become MapleStory-like:
  - short for ordinary skills;
  - long only for ultimates, which all share one consistent rotation time so a burst window lines up.
- Skills that feel bad in a full rotation may be reworked.

**Armor is per class, like MapleStory.** Many early-game pieces fit every class.

**Potentials:** kept, stats only, on tier 160 and up.

## What MapleStory does (the reference)

**Gear by level, in sets.** Each set is bought or dropped around its bosses: Root Abyss 150, AbsoLab 160, Arcane Umbra 200, then Eternal.
- A set's pieces carry modest base stats. For example, AbsoLab's shoulder is +14 all stats and +10 attack. Arcane's is +35 all stats and +20 attack.
- Most of a set's strength is its set effect:
  - AbsoLab: about +135 attack, +30 all stats, +30% boss damage and ignore-defence.
  - Arcane Umbra: about +195 attack across seven pieces.
- Set effects are attack, all stats, boss damage, ignore-defence and HP. They are never crit, attack speed or cooldown.

**Star Force** (our Anvil, +0 to +20) adds flat stats and attack, more at higher item levels.

**Flames (bonus stats):**
- One to four lines, each from tier 1 to 7, drawn from:
  - flat stats and dual stats
  - HP
  - attack
  - all stats % (1 to 7%)
  - weapon only: boss damage % (2 to 14%) and damage % (1 to 7%)
- Boss gear always has four lines, two tiers up.
- Flames are rerolled with Rebirth Flames.

**Potential (cubes):** a separate grade with three lines.
- Cooldown lines appear only on hats.
- Crit damage lines appear only on gloves.

**Crit rate and attack speed come from the class's skills,** not from gear.

## Afterwish's version

### Tiers and sets

There are eleven tiers, each a set of five pieces (weapon, helm, chest, boots, ring), with a fixed level to wear them:

| Tier | Where it comes from | Set |
| --- | --- | --- |
| 10 | Greenwood quests, its field boss, crafting | the road's first |
| 30 | The Warden, the Marches | |
| 50 | Frostfall and Sunscar bosses and elders | |
| 70 | The Mycelord, Gloomcap, Stormspire | |
| 90 | The Unmade, the Herald, the Asker, the Starfall | |
| 100 | Saltmere, Amberwood, Veilmoor (their bosses) | |
| 120 | Ironroot, Mirrorlake, the Gilded Ruin | |
| 140 | Highcloud, the Bonefields | |
| 160 | The Deep's Primordials; the Deep's shop | |
| 180 | Caelum's Granted; Caelum's shop | |
| 200 | Lacuna's bosses; the daily-boss shop (the Arcane-style route) | the Eternal set |

- Names and looks are original, one set per area. Weapons are the class's own. Armor fits every class and gives all four stats, as AbsoLab and Arcane do.
- A piece's base stats grow with its tier: about MapleStory's step from one set to the next.
- Set effects at 2, 3, 4 and 5 pieces: attack, all stats, boss damage %, HP %. The full set is worth about as much as all the pieces' own attack together, as in MapleStory.

### The Anvil (+0 to +20)

The Anvil stays as it is now, tempering past +10 included. It adds to a piece's base stats, more at higher tiers. It no longer decides the colour.

### Flames decide rarity (the new direction)

- Every piece has one to four flame lines. Boss gear always has four, two tiers up (tiers 3 to 7). Quest, craft and shop gear has tiers 1 to 5.
- The lines, by slot:
  - **Any piece:** STR, DEX, INT, LUK, a pair of them, HP, armor, Attack or Magic Attack, all stats %.
  - **Weapon only:** boss damage % and damage %.
  - **Never:** crit, attack speed, ability haste or move speed.
- Values grow with tier (piece level), as MapleStory's do.
- **Rarity is the flame score.** Each line's tier is weighed by how much its stat helps, and the total picks the colour:
  - Common, Uncommon, Rare, Epic, Mythic, Ancient, Immortal.
  - An Immortal is boss gear with near-perfect flames. Anyone can aim at it, so it is no longer a drop that never comes.
- **Rerolling:**
  - **Recasting Sand** rerolls flames (tiers 1 to 6, boss gear up two). Sand already comes from many places.
  - A rarer **Starfire**, from Hard bosses and the top shop, rolls tiers 2 to 7 (boss gear up two, capped at 7). It has a small chance at the top tier, as MapleStory's Eternal flame does.

### Potentials (Wishglass) become stats only

- Grades and Wishglass stay, but only plain stat lines remain:
  - boss %, damage %, Nightmare-boss %
  - crit damage (ring only)
  - ability haste (helm only, a few points a line, like MapleStory's hat cooldown line)
  - armor
- The parry burst, falling star and form lines go.
- Potentials can go on tier 160 and up.

### Crit, attack speed and haste

- These no longer come from gear lines, so the absurd numbers on Eternal lines are gone.
- A hero gets them as MapleStory's jobs do: from job advancements (a class's mastery gives crit rate and attack speed at each job), Hyper Stats, talents and skills.
- The totals are measured so that an average hero at 200 has about MapleStory's numbers: crit rate around 60 to 100% with everything, cooldowns never near 1 second.

### Eternal (tier 200)

- Eternal pieces are the 200 set.
- Feeding an Eternal still levels it from 1 to 30. Each level now raises its **base stats** (about 1.6× from level 1 to 30). Ko Ko asked for this.
- Passives go.
- The **Eternal weapon** gets one special ability, freed by a quest line, like MapleStory's liberated weapons. It is one more skill on a button for each class, and its strength is about what the passives gave.

### Where gear comes from, the Anvil, the bag

- **Fields:** no gear. They drop materials, gold, Sand, potions, and now and then a set token that the Anvil turns into a piece of your choice of that tier. (Ko Ko hasn't answered on tokens yet.)
- **Bosses:**
  - Normal drops one or two pieces of its tier.
  - Hard drops two or three, two flame tiers up, with Starfire.
  - Normal pays its drop once a day, Hard once a week.
- **Main quests:** one piece of their region's tier.
- **Crafting:** any piece of a tier whose boss you have beaten, from that tier's materials.
- **Shops:** the 160, 180 and 200 sets, for a coin from that area's daily and weekly bosses.
- **Auto-scrap:** by tier. "Scrap pieces below tier N that are no better than what I wear." Set pieces you are collecting are kept by default. Scrapping gives that tier's material.

### Boss difficulty

- An antechamber before each boss room. It is safe, as a town is.
- Its door stone offers Normal or Hard, shows what each drops and the Combat Power it asks for, and holds the party leader's choice.
- **Hard:** about 3× health, 1.6× damage, one more move. It opens once that boss's Normal has been beaten.
- **The names:** MapleStory's "Chaos" is history from its 2010 Chaos update and the Root Abyss bosses that kept the word. Later bosses use Hard for the same step. We use Normal and Hard. A third step can come later under our own name.

### Strength stays on the curve

- The climb is tuned to the hero strength in levels200.js `heroCp`: Ancient gear at 100, Immortal +5 at 160, Immortal +10 at 200.
- The new tiers, flames and set effects are sized so an average hero at each level has the same strength as now. The boss and farm bots are run again to prove it before anything else is retuned.

### Saves (dry run first)

- Each item becomes the same-slot piece of the tier at or below its item level, and keeps its +N (at most +20).
- Its flame lines are made from its old stats, and its rarity follows.
- Eternals become 200 pieces at their level.
- Immortal effects, set effects, Eternal passives and non-stat Potential lines go.
- The dry run compares every character's strength before and after, and lifts anyone who would come out weaker.

## Order of the work (round 3)

Each stage ends with every test passing, then a commit.

1. **The gear model.**
   - Tiers and sets, with class armor plus all-class early pieces.
   - Base stats and the Anvil on them.
   - Flames, with rarity from the flame score.
   - Eternal base growth.
   - Potentials to stats only.
   - Crit from sets, Potentials, Hyper Stats and the Rogue's own.
   - Ability haste out, cooldown reset chance in.
2. **Cooldowns, MapleStory-like.** Ordinary skills short, ultimates on one rotation time. Then a rotation pass over every class, reworking skills that feel bad.
3. **Balance.** Hero strength at every level against `heroCp`; farm and boss bots at every tier.
4. **Where gear comes from:**
   - bosses (Normal and Hard)
   - quests, crafting, shops
   - storage
   - fields to EXP only, chests cut, shards spent at NPCs
5. **Runes and bonus portals,** in place of the world events.
6. **Antechambers and Normal/Hard** for every boss with a room.
7. **The Eternal weapon's ability** and its quest.
8. **The UI:** tooltips, the Anvil, flames, the bag, storage, shops.
9. **Save conversion** and the dry-run report.
10. **The auction** (its own design first; selling is Ko Ko's call).
11. **Everything again,** then Ko Ko's playtest.

## Order of the work (round 2, kept for reference)


Each stage ends with every test passing, then a commit.

1. The gear model:
   - tiers, sets and base stats
   - flames and rarity from flames
   - the Anvil on the new base
   - Eternal base growth
   - Potentials to stats only
   - crit, attack speed and haste moved to jobs
   - Tests for each.
2. Balance:
   - The hero strength at every level measured against `heroCp`.
   - Farm and boss bots at 30, 60, 90, 100, 120, 140, 160, 180 and 200.
3. Drops, quests, crafting, shops, set tokens, auto-scrap.
4. Antechambers and Normal/Hard for every boss with a room.
5. The Eternal weapon's ability and its quest.
6. The UI: tooltips, the Anvil, flames, the bag, the shops.
7. Save conversion and the new dry-run report for Ko Ko.
8. Everything again:
   - all tests, server-world, the UI checks
   - story bots and climb bots through every tier
   - a look at every screen
   - then Ko Ko's playtest.

## Status (working notes, kept up to date)

The work is on the branch `gear-rework` (off `level200`). It is merged back once every test passes again.

**Stage 1, the gear model**
- Done:
  - sim/gear.js (tiers, sets, flames, rarity from flames, set effects, `convertOld`, the starter tier), with test/gear.test.mjs.
  - items.js:
    - `rollItem` makes new pieces. `LEGACY_ROLL.on` brings back the old rolls, for converters and calibration only.
    - `itemStats` and `sumGearStats(equipped, cls)` include set effects.
    - New stat keys: allStat, allPct, boss, dmg, ied, hpPct.
  - world.js:
    - old gear is converted on load;
    - new keys feed the stats, with gear's boss, damage and IED;
    - every piece needs its level to wear it.
- Calibration (/tmp/work/gearcal.mjs: old vs new CP of the expected hero, four classes). The road from 10 to 100 matches within about 5% with `TIER_POWER` in gear.js.
- Past 100 the new gear makes its own curve: about 14× from 100 to 200, against the old 93×. Plan: adopt it as the new `heroCp` (levels200.js) once haste, cooldowns, Potentials and Eternal growth are in, then refit bosses (fitall.sh) and area tunes (farm bench).
- Done since:
  - ability haste is now a cooldown-reset chance (CONFIG.CD_RESET: 0.1% a point, 25% cap; never on R);
  - every R ultimate is on 40 s;
  - the archer's free crit is gone;
  - Potentials are stats only, tier 160+, with reset on helms and crit damage on rings;
  - Eternals are the 200 set: their base grows 2% a level, no passives, and they need level 200 to wear;
  - flame rolls ('flame' command, Sand or Starfire);
  - uniques keep their names; the keepsake follows your tier;
  - gear stats no longer count for less as you level past 100 (the two-part statFactor).
- sim.test is down to 5 failing checks, all strength past 100 (the Wilds IV, Vesper, the Caelum trail). They wait for the new curve.
- Other tests failing: mend, tester, items-ui, signature, job3, anvil, lookforward, fieldboss, mana, level200, check.
- To do in stage 1:
  - ability haste out and cooldown-reset chance in (stage 2 is the cooldowns);
  - crit sources (the Rogue's own, sets, Potentials, Hyper);
  - Potentials stats only, tier 160+;
  - Eternal: feeding, the base growth, no passives;
  - flame reroll commands (Recasting Sand, Starfire) in place of the old line reroll, enchant and reforge;
  - remove the dead Immortal-effect and set-effect code and their tests;
  - sim.test has 77 failing checks to go through, most of them for removed features.

**Round 4 (14 December, afternoon): balance until every test passes. All 72 test commands and `npm run check` pass.**
- How the new gear is measured. Boss damage a second on the bench (test/bench-dps.mjs, average player, twelve subclasses)
  of the expected hero at each level (the PLAN: level, colour, +N), against the `level200` branch. Combat Power is no
  longer the yardstick: the old one counted attack speed, crit and haste that piled up late, so equal CP was not equal
  damage (the old hero at 200 had 3x the CP of the new for the same damage).
- `TIER_POWER` (gear.js) refitted to that (/tmp/work/tpfit2.sh), with each tier's weapon at least 5% a step above the
  last. Boss DPS against the reference: 10 1.15, 30 1.08, 50 1.01, 70 1.01, 90 1.02, 100 1.14, 120 to 200 1.00.
  The early tiers can't go lower without falling under the tier before; 100 is the jump to the 100 sets.
- Flames: the score counts only lines the class uses (a line of someone else's stat counts nothing, Health and Armor half,
  the second stat half). Colours are 0, 3, 6, 10, 13, 17, 21; Ancient and Immortal only on boss gear. A boss drop is mostly
  Epic or Legendary; Starfire on boss gear gives Ancient about one try in eight, Immortal about one in a hundred. Flames
  are now worth 30 to 45% of a hero's Attack, so the colour shows how good a piece is.
- Cooldowns, MapleStory-like (stage 2, first pass): every skill but an ultimate comes back in half its written time
  (CONFIG.CD_BASE), the E in 0.3 of it (CD_BASE_MOVE: a dash every 2 to 3 s, as movement is in MapleStory), the ultimates
  keep 36 to 40 s. Mana costs halved with it (same mana a second). Give-backs written in seconds are shares of the
  cooldown, so they halve too. Combat Power counts skills by that pace.
- Mends restore 2.2x what their tables say (MEND_MORE), as fewer, larger hits gave fewer rolls.
- Bosses: each boss's health in levels200.js BOSS_FIT is raised by what the expected hero's 10% Ignore Defence (a set's
  four pieces) takes off its Defence: 1.07 on the Far Lands, 1.3 to 1.9 in the Deep, Caelum and Lacuna. Checked in real
  fights (Vesper, six subclasses, the farm bot with real Defence): all six kill her within two minutes, no downs.
- `heroCp` (levels200.js) is the new expected hero's CP: 141k at 100 to 4.5M at 200 (was 170k to 15.8M). The quest bosses'
  CP asks (bosscp.js) are scaled to it; the road's by the CP ratio at their level. Gates follow BOSS_CP as before.
- Peril II to IV (Asterfell, the Starwell, the Wilds, all level 100) were sized for Immortals +8, which hit four times as
  hard as plain gear; the best gear at 100 is now about 1.5x plain. Their health and damage: 1.5/1.25, 2/1.45, 2.6/1.7
  (were 2.2/1.5, 3.6/1.9, 6/2.5). The Wilds IV farm: 15 to 30 kills in 90 s, no downs (the reference: 16 to 39).
- Subclasses: POWER mid and late refitted (test/power-fit.mjs), NOSPEC_POWER (/tmp/work/basefit.mjs) and EARLY_POWER
  (/tmp/work/earlyfit.mjs, level 40) too. From 70 to 200 every subclass is within 0.84 to 1.24 of the middle one (the
  reference ranged 0.52 to 2.48).
- The farm bot (test/balance.mjs) presses its whole bar now, not only Q, W and R, but leaves the Bulwark's Hold the Line
  (it roots her) for bosses. `farm({ spec, job })` makes a hero in a subclass.
- Tests changed for these rules (each says why): cooldown values in chains, kitbind, passives, follows, signature2 and
  sim (dodge refund, the floor); the level-gap check measures against an even hit; Wishthief counts the tenths it took;
  the Vesper check uses her real Defence and a Berserker; mend counts MEND_MORE.
- Still to do in stage 2: a rotation pass, class by class, now that skills come back sooner (Ko Ko: "feel free to rework
  skills that may not feel as good for full rotations").

**Stage 4, where gear comes from (14 December, evening; branch skills-rework): done in the sim** (sim/gearsources.js,
test/gearsources.test.mjs).
- Fields: no gear. Each enemy drops its area's Ore (`ore10` to `ore180`), about twice as often as gear fell; elites 2
  more, Storied 4, the Wishthief 6. Sand as before (items.js SAND). Wishstruck only from bosses.
- Bosses out in the world: one or two pieces of their tier (boss gear) on the first fall each day to that hero, Ore
  after; each opens its tier's crafting (`tiersOpen`; a hero from before gets the tiers of the bosses it had beaten).
  The Deep's and Caelum's bosses also give a Boss Coin on that first fall.
- Quests done once give a piece as before; repeatable ones give 5 Ore instead.
- Crafting (`craftGear`): a piece of an opened tier, of the slot chosen, for 12 Ore and 150 gold a tier level (flames
  as quest gear's).
- The Boss Coin shop (`buyGear`): Emberdeep (160) for 30 coins, Heavenwrought (180) for 60. Coins from the Boss Hall
  (daily 2, weekly 8, Hard 2.5 times) and the Deep's and Caelum's bosses. The 200 set stays the Eternal forge.
- Chests: gold, potions, Ore and Sand; no gear, no Immortal Fragments.
- Scrapping a piece gives its tier's Ore (boss gear twice).
- The account's storage (`stashPut`, `stashTake`, in a town, 40 pieces), kept with the account like the Wish Token shop
  (in the browser, and on the server's account store).
- Auto-scrap is switched off once for every hero (Ko Ko: "nothing scraps itself away"); it can still be turned on.
- Still to do with stage 8 (the UI): the Anvil's Craft tab, the Boss Coin shop in the Boss Hall window, the storage in
  the bag, Ore in the materials list; Immortal Fragments crafted at an NPC rather than in the gear screen.

**Stage 5, runes and Bounty Hunts (14 December, evening): done** (sim/surprises.js EVENTS.rune, .hunt; test/fieldevents.test.mjs).
- The events that come by themselves are now a **rune** (45%) or a **Bounty Hunt portal**, and a Breach (20%) where one
  can open. Meteors and shrines no longer come by themselves (their code stays, for anything that calls them).
- A rune stays 150 s; touched, everyone within 25 m gets +100% EXP for five minutes (carried from map to map, shown in
  the event line as it runs down).
- A Bounty Hunt portal stays 120 s; stepped into, thirty seconds of waves round it, paid 3% of a level at a full share
  (by each hero's share, as the old events were), no chest.
- Drawn: the rune a turning green stone over its ring, the portal a standing ring of blue light, each with its pillar and
  its minimap dot.

**Stage 6, Normal and Hard for every boss with a room (14 December, evening): done** (sim/gearsources.js LAIR_HARD,
world.js lairTick, test/lairs.test.mjs).
- The boss's own room is the antechamber: there is nothing else in it, and once that boss has fallen to a hero there it
  waits, doing nothing, while a card (the door stone) asks Normal or Hard. Walking up to it or striking it is Normal.
  The first fight is Normal with no question, as before. The Boss Hall keeps its own window.
- Hard: three times the health, 1.6 times the damage. Its pay once a week (Normal once a day): two or three boss pieces
  with flames rolled as Starfire rolls them, and a Starfire. Only for a hero who has beaten that boss.
- Not done: Hard's "one more move" (each boss needs its own; left for a pass with players' data). The Combat Power each
  asks is not on the card yet (the room's gate already says it on the way in).

**Stage 7, the Eternal weapon's ability (14 December, evening): done** (sim/liberate.js, test/liberate.test.mjs).
- The waking: wear an Eternal weapon at level 10; beat five bosses of level 180+ with it in hand (the Boss Hall counts);
  give the forge 40 Eternal Fragments (`libFree`). Then it is woken for good, on any Eternal weapon the hero wears.
- The skill, one a class (Unending Edge, Last Light Volley, Endless Night, Undying Star): everything within 9 m, every
  2 minutes (with the burst), on 4 ('-' over the shoulder), beside the 5th Job's on the bar. About 5 to 6% of a long
  fight's damage (sized from the 5th Job's bench shares), what the Eternal passives gave.
- The steps show in the Eternal tab (stage 8) and as banners as each is met.

**Stage 8, the UI (14 December, evening)** (ui/forge.js, test/forge.py).
- The gear window's **Forge** tab: Craft (each tier, its Ore, its gold, a button for each slot; a tier not yet opened
  says why), the Boss Coin shop (the 160 and 180 sets), and the account's Storage (click a piece to move it; in a town).
- The Eternal tab shows the weapon's waking, step by step, with its Wake button at the third.
- A boss room's door stone card (Normal or Hard), the rune and the Bounty Hunt in the event line, Ore messages only when
  there is enough for a piece, the chest hint and the streak texts brought to the new sources.
- Ko Ko (18:39): the skill page follows MapleStory's skill window: a framed window, job tabs (1st to 5th), the job's
  skills in two columns (icon, name, Lv. and +), everything else in the tooltip, SP and Auto Assign at the foot.
  A locked skill on the bar says "Learn"; the bar's points note points to the skill page (L).
- Not done: Immortal Fragments still crafted from the gear screen (Ko Ko asked for NPCs); the Boss Coin shop only in
  the Forge tab (not also the Boss Hall window).
