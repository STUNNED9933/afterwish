# Each subclass its own character (proposal, for Ko Ko)

Written 14 December 2026 on the `level200` branch. Nothing here is built yet. Ko Ko decided (13 December, evening):
each of the twelve subclasses becomes its own character, as MapleStory's jobs are; each has its own region for its
main story; all the stories meet in the Deep and Caelum, as MapleStory's do in the Arcane River. Story beats, region
names and looks are Ko Ko's to decide, so this page sets out the shape and the choices, with a recommendation for each.

## Why (from Ko Ko's message)

With STR, DEX, INT and LUK, two subclasses of one class can want different stats (Berserker and Bulwark are both
STR/DEX today, but Corsair and Assassin, or Grovekeeper and Sharpshooter, pull apart as the stat rules grow). One
character per subclass means each has its own AP, gear and build, with nothing to undo when switching.

## What changes for a player

| Today | Proposed |
| --- | --- |
| Four characters per account, one per class (warrior, archer, rogue, mage) | Twelve character slots, one per subclass |
| Pick a class; pick a subclass at level 30 | Pick the subclass when making the character; its own kit from level 1 (the class's four basic skills first, its own from 10) |
| Everyone starts in Haven, the Greenwood | Each subclass starts in its own home and region (below), joins the shared road later |
| One main story | Each subclass's own story to its join point, then the shared story to The Unmade, then the Deep, Caelum, Lacuna |

## Existing characters (conversion)

- A character that has chosen its subclass becomes that subclass's character, everything kept.
- A character under 30 with no subclass keeps its class until 30; choosing at 30 makes it that subclass's character.
- The other subclasses of the class start empty.
- Account-wide things stay account-wide (cosmetics, ranks, Wishkeep, collections, titles).

## Regions for the subclass stories

Twelve new regions is a large amount of content (each of today's regions is 4 to 6 maps with their quests). Three ways:

1. **One home per class, a branch per subclass (recommended to start).** Four new starting regions, one per class
   (each a town and three or four maps, levels 1 to about 20), with a quest line of its own for each subclass inside
   it. Each subclass's last chapter goes to a map of its own. Everyone joins the shared road at the Ashen Marches
   (about level 20). Twelve stories, four regions: about a third of the work of option 2.
2. **A region per subclass.** Twelve regions of three or four maps each. The fullest, the most work: months of maps,
   models and writing.
3. **Start with the four, grow to twelve.** Option 1 now; a subclass gets its own region when there is time
   (the Corsair's pirate coast first, as asked).

The Corsair's pirate region, and the ghost-pirate idea, fit in any of the three: in option 1 it is the rogue home's
coast, with the Corsair's chapter at sea.

## Where they meet

As built on this branch: everyone takes the shared road (Marches to the Starfall, levels 20 to 99) to The Unmade, then
the Deep (100 to 144), Caelum (145 to 170), Lacuna (170 to 200). That is the Arcane River's place in this game. Each
subclass's own story can come back once there: a line of its own in each Depth and on the Sky Road, as MapleStory's
jobs each have lines in the Arcane River's quests.

## What it takes to build (option 1)

- Account store and server: characters keyed by subclass, not class (`game-server/accounts.mjs` charsOf), with the
  conversion above; character select with twelve slots; the save's `cls` stays the class (the kits and gear use it),
  a new `char` key is the subclass.
- The subclass is fixed from level 1: the level-30 choice and the instructor's A Path of Your Own go; job advancement
  stays.
- Four starting regions: maps, towns, people, quests (twelve story lines), art and music.
- Tests: every check that makes a character by class.

## Ko Ko's decisions

1. Option 1, 2 or 3 for the regions.
2. The four (or twelve) home regions: names, looks, and each subclass's story in a line or two.
3. Whether the base class period stays (basic skills to 10) or each subclass starts in its own kit at once.
4. When: before the level-200 release, or after it (recommended after: the conversion to 200 is already a lot to
   test at once).
