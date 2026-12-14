# Gear rework: gear by level, rarity from the anvil, gear from bosses

Ko Ko, 14 Dec 2026. These are his choices, and the plan for building them on the `level200` branch. Nothing here goes live, and no save is converted, until he has seen the dry-run report and said yes.

## What Ko Ko chose

- **Eleven gear tiers, each a set:** 10, 30, 50, 70 and 90 on the road; 100, 120 and 140 in the Far Lands; 160 in the Deep; 180 in Caelum; 200 in Lacuna.
  - Every piece has a fixed level to wear it.
  - Each set's bonus is stats only, and big enough to matter.
- **Rarity is the anvil's colour.** It shows how far a piece is upgraded, and it never drops by chance:
  - +0 Common, +3 Uncommon, +6 Rare, +9 Epic, +12 Mythic, +16 Ancient, +20 Immortal.
- **Stats only, as in MapleStory.** These are removed:
  - Eternal passives.
  - Immortal unique effects.
  - Subclass set effects.
  - The top weapon gets a special ability instead, like a liberated weapon.
- **Gear mostly from bosses,** plus quests, crafting and shops. Fields stop dropping gear, so the bag fills slowly.
  - Some shops trade for the top gear with a currency, as MapleStory does with the Arcane set.
  - Auto-scrap gets reworked.
- **Bosses get a difficulty choice,** made in a small safe room before the boss room where no enemy can reach you.
  - Harder means much harder, and much better drops, like Normal Zakum and Chaos Zakum.
- **Saves are converted.** Each item becomes the matching piece of the new pool and keeps its +N. This is shown in the dry-run report first.

## Why MapleStory says "Chaos" for some bosses and "Hard" for others

- It is history, not a rule.
  - "Chaos" comes from the Chaos update of 2010–11, which brought the first harder versions: Chaos Zakum and Chaos Horntail.
  - Root Abyss (2013) kept the word.
  - Most bosses since then (Hilla, Lucid, Will and others) use Hard.
- Today the ladder runs Easy, Normal, Hard or Chaos, then Extreme. Chaos and Hard sit at the same step. A boss has one or the other, rarely both.
- **For Afterwish: Normal, then Hard.**
  - Normal is each boss as it is tuned now.
  - Hard is the big step.
  - A third step can come later for the hardest players, under a name of our own.

## How strong gear is

The climb is already tuned to one curve of hero strength: `heroCp` in levels200.js. Every boss and map was fitted to it, with these points:
- Ancient at 100.
- Immortal +5 at 160.
- Immortal +10 at 200.

The new gear is built to give the same strength at those levels, so nothing already tuned needs retuning.

A piece's strength comes from four things:
1. **Its tier.** Each tier's base stats grow the way item level does now. A tier's set, fully worn and at +0, matches what that level's gear gives now at its expected rarity.
2. **The anvil, +0 to +20.** The steps are as now, with tempering past +10. The colour follows the + level.
3. **Its lines.**
   - Three stat lines on every piece, drawn from a pool of plain stats: main stat %, attack %, crit, boss damage, health %, cooldown and so on.
   - Lines are rerolled with Recasting Sand.
   - A line's size grows with the tier.
   - No line does anything but add a stat.
4. **Its set.**
   - Bonuses at 2, 3 and 5 pieces of the same tier.
   - Worn pieces don't have to be the same class's, except the weapon.
   - The 5-piece bonus is the big one: about as much as one tier's step.

The 200 weapon has a special ability. It is unlocked by a quest line and is the same idea for each class: one extra skill on a button. It replaces what Eternal passives did. Its strength is about what an Eternal 30 set's passives added.

## Where gear comes from

| Source | What it gives |
| --- | --- |
| Bosses (rooms, field bosses, elders) | That tier's pieces. Normal: one or two pieces, with ordinary lines. Hard: two or three pieces, better lines, and a chance at the tier's weapon. |
| Main quests | One piece of the region's tier per region, so a new hero always has a set to start on |
| Crafting (the anvil) | Any piece of a tier you have beaten that tier's boss in, from that tier's materials (fields drop materials, not gear) |
| Shops | The 160, 180 and 200 sets, bought with a currency from the daily and weekly bosses. This is the Arcane-style route Ko Ko asked for, and the steady way to the top set. |
| Fields | Materials, gold, Recasting Sand, potions. No gear. |

## Boss difficulty

- **Before each boss room is an antechamber:**
  - It is safe, as a town is.
  - Its door stone gives the choice: Normal or Hard.
  - It shows what each difficulty drops and the Combat Power it asks for.
  - A party chooses together, and the leader's choice holds.
- **Hard:**
  - About 3× health and 1.6× damage.
  - One more move.
  - Opens after the boss's Normal is beaten once.
- **How often:**
  - Normal pays its drop once a day.
  - Hard pays once a week.
  - You can fight either as often as you like.
  - This matches Ko Ko's dailies and weeklies, and keeps the bag from filling.

## Auto-scrap

- Fewer drops mean less of it is needed. It now works by tier, not rarity: "scrap pieces below tier N that aren't better than what I wear".
- "Keep set pieces I am collecting" is on by default.
- Scrapping gives that tier's crafting material.

## Saves (dry run first)

- Each item becomes the piece of the same slot from the tier at or below its item level, and keeps its +N (at most +20).
- Its lines are rolled from its old stats, so it keeps the strongest of them.
- Eternals become 200-tier pieces at the + their level maps to.
- Immortal effects, set effects and Eternal passives go, and nothing is lost in raw strength: the dry run compares every character's Combat Power before and after, and lifts anyone who would come out weaker.

## Pushback, and what I would do differently

- **Fields with no gear at all can feel thin** at 25 to 40 minutes a level.
  - I'd have fields drop tier materials and now and then a "set token" that turns into a piece of your choice at the anvil.
  - That still never fills the bag.
- **Taking out the subclass set effects removes some build identity.**
  - Subclasses keep it through their skills and talents. Nothing else is lost.
  - If it feels flat later, the weapon ability can differ by subclass.

## Order of the work

1. The gear pool, the tiers and the set bonuses as data, the stat lines, and rarity from the anvil, with tests.
2. Drops: bosses, quests, crafting, shops and fields as above, plus the new auto-scrap.
3. Antechambers and Normal/Hard for every boss with a room, with their drops and weekly limits.
4. Taking out Eternal passives, Immortal effects and set effects, and adding the 200 weapon's ability.
5. Save conversion and a new dry-run report for Ko Ko.
6. The whole climb measured again (farm and boss bots) against the strength curve. Then every test, and Ko Ko's playtest.
