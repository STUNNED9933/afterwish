# Class origins: a different first hour for each class

Ko Ko, 24 Dec 2026: "i want a story wiki for each different class with different starting story quests, so players
who try a new class has different starting story quests (like maplestory jobs like zero or angelic blaster etc) each
time (though the total reward at the end would amount to the same and will converge into the same main story)."

**Status: built in 2.30.0 as proposed below (four origins, beside The Road Out), with the changes listed at the end.
The story beats are Ko Ko's to change: every line is data in `src/sim/story.js` (`or_*`).**

## What stays true for every class

Whoever you play, you are the same person: Wren's ward, nineteen years in Haven, who always wakes up. That is the
main story's secret, so no origin may tell it, and none may give the hero a different birth or home. What an origin
can tell is the part nobody has told yet: **what you did in Haven before the road, and why you fight the way you
do.** A Warrior stood the fence. An Archer fed the town. A Rogue went out after dark for what Haven could not do
without. A Mage found that small things went their way when they wanted them hard enough.

Each origin is also the story of **being watched**. At level 10 Wren already says: "There's somebody by the well come
a long way to see you." Each class's master has a first line that only makes sense if they have been watching
(Kestrel: "Been watching you from the roof."; Sable: "Didn't hear me come in, did you."; Ysolde: "Your weapon arm
rides a little high."). The origins plant that: by the last quest the hero knows somebody has been walking their
ground ahead of them. Then all four join the story everyone shares, at **Someone by the Well**.

## Shape (the same for all four, so the rewards are the same)

Five quests, at levels 1, 3, 5, 7 and 9, given the moment the opening ends, beside Wren's The Road Out (which stays:
it is where every hero learns that Husks get back up). Each step has the same kind of goal and the same pay in every
class; only the people, the places, the twist and the telling differ. A test holds the four lines to equal totals.

| Step | Level | Goal (same for all) | Pay (same for all) |
|---|---|---|---|
| 1 | 1 | Put down 5 Husks on the Greenwood road | exp 0.8, 40 gold, a Fine piece for the class |
| 2 | 3 | Bring back 4 of something the Husks carry | exp 0.8, 50 gold |
| 3 | 5 | 8 Spitters, with the class's own twist | exp 1.0, 70 gold, a Fine piece |
| 4 | 7 | Reach a place up the trail and read what is there | exp 0.8, 60 gold, 1 ticket |
| 5 | 9 | A named Husk and its pack | exp 1.2, 120 gold, the origin's title |

The twist at step 3 is the one that class's First Job tests two levels later, so the origin teaches it first:
Warrior parry, Archer three in a breath (streak), Rogue answer after turning a blow (riposte), Mage parry.

The fifth quest pays a **title** (a look, not power): of the Dusk Watch, Pot-Filler, Quiet Feet, of Small Wants.

A hero made before this exists can still take their class's line at any level: it is their own past, and the pay
scales with level like every quest's.

## Warrior: The Dusk Watch

*You have carried iron for Bram's forge since you could lift it. This year your name goes on the watch roll.*

People: **Ines**, Keeper of the Rolls, who writes the watch; **Bram**, who made everything the watch carries.

1. **Name on the Roll** (Ines). Your first dusk on the fence. Five Husks reach it; you put them down and do not
   follow them back up the road. "A watchman who chases is a gap in the fence."
2. **What the Forge Eats** (Bram). The Husks still carry what they carried the day it happened. Four bent blades off
   them, for the fire. "Don't look at the makers' marks. I do, and I wish I didn't."
3. **Hold, Don't Chase** (Ines). Spitters at the fence line. Eight, and turn two of their blows aside. "Your job is
   to be stood where the blow lands. That is the whole of it."
4. **The Old Post** (Ines). A watch post up the Greenwood trail, not manned in nineteen years. Go and read the names
   cut in its beam. The last one is cut fresh, in a soldier's square hand. It is not a Haven name.
5. **The One Who Kept Walking** (Bram). A Husk in a watchman's helm brings a pack to the fence every dusk, as if
   still relieving the guard. Put it down gently. Bram, after: "There's a Dame by the well asking who taught you
   to stand like that. I said nobody. She said that was the right answer."

Joins: Dame Ysolde, Master of Arms.

## Archer: Something for the Pot

*Nothing living is left near the road, so you learned to shoot far: the river, the hives, the high branches.
Haven eats because you do not miss often.*

People: **Hobb**, who fishes the Greenwood water and taught you to wait; **Wenna** of Thistledown, whose hives you
have kept clear from a distance for years without her knowing who.

1. **Count Your Arrows** (Hobb). Five Husks, from as far off as you can manage, and fetch every arrow back. "An
   arrow's a day of my whittling. A Husk's nowt, it'll be up again by supper."
2. **Quills** (Hobb). Four Spitter quills for fletching. "They throw better than they've any right to. Borrow it."
3. **Three in a Breath** (Hobb). Eight Spitters, three of them inside one breath. "One at a time is fishing. This
   isn't fishing."
4. **The High Branch** (Wenna). The lookout oak above the trail. From the top you can see her hives, the keep, and
   the mountain. Set in the trunk, higher than you can reach, is one black-fletched arrow. Nobody in Haven fletches
   in black.
5. **The Shot You Don't Take** (Hobb). A Husk with a hunting horn still calls a pack together at dusk. Put the pack
   down; Hobb asks you to leave the horn where it falls. When you get home there is a black-fletched arrow in your
   own doorpost, at eye height this time.

Joins: Kestrel Vane, Master of the Bow.

## Rogue: Quiet Feet

*The Husks turn for noise and for light. You found out young that they do not turn for you. So when Haven needs
something from the wrong side of the fence, after dark, it is you who goes.*

People: **Merrow**, whose potion shop runs on what you bring back; **Sister Odile**, who asks no questions about how
her herbs arrive.

1. **After Dark** (Merrow). Merrow's crates were left at the old cart when the road closed. Five Husks stand round
   it. "Don't be brave. Brave is loud."
2. **Bottles** (Merrow). The carters among the Husks still carry stoppered bottles. Four of them. "Glass like that
   isn't made now. Mind you bring the stoppers."
3. **Let Them Swing First** (Odile). Eight Spitters, and twice answer only after you have turned a blow. "I set
   bones for a living, love. The ones who strike first are my best customers."
4. **Chalk** (Merrow). The toll-house up the trail is as far as you have ever marked a route. Go and see that your
   chalk still shows. It does. So does someone else's, one doorway further on, in a neater hand, and newer.
5. **The Carter** (Merrow). The lead carter still walks his round with a pack at his heels. Put him down, and bring
   Merrow nothing of his. Home again, your own door is on the latch from the inside, and nothing has been taken.

Joins: Sable, Master of Blades.

## Mage: Small Wants

*Candles catch when you look at them too long. Kettles boil early. Wren calls it luck and changes the subject.
Aldo Vane calls it something to practise well away from his paper.*

People: **Aldo Vane**, the bookseller, who lends you what he should not; **Sister Odile**, who was a physician's
apprentice up the mountain and knows more than she says.

1. **Not in the Shop** (Aldo). Five Husks on the road, with the staff. "Out there. Where the only thing that can
   burn has already been dead nineteen years."
2. **Borrowed Light** (Aldo). A little light clings to the Husks. Bring four motes of it in a jar. "It isn't theirs.
   I should like to know whose it is."
3. **Keep Your Head** (Odile). Eight Spitters, and turn two blows aside without losing the thought you were
   holding. "Anybody can want a thing. Wanting it while something spits at you is the trade."
4. **The Line Under the Road** (Aldo). A standing stone up the trail hums if you lay a hand on it. Something runs
   under the road from the mountain, under Haven, and on. Aldo's oldest book calls them lines. The stone is warm on
   one side, as if someone has just taken a hand away.
5. **What Answers** (Aldo). A Husk in a scholar's hood, with others gathered round it as if at a lecture. Put it
   down. When you come back past the stone, the hum has stopped, and a tall man from the White Pass is standing with
   his palm flat on it, listening.

Joins: Halvard of the White Pass, Master of the Arts.

## What I would build, once the beats are approved

- The twenty quests as data in `src/sim/story.js` (class-gated the way the First Job quests already are), with full
  offers and thanks in each speaker's own voice; four gather items; four named Husks; four titles.
- The masters' greetings at level 10 pick up the thread when the origin is finished.
- A test that the four lines pay the same in total, that each is offered only to its class, and that all four lead
  to Someone by the Well.
- **The story wiki**: a page for each class on the game's wiki, written from the same data, telling the origin as a
  story with its quests in order. Spoiler rule as elsewhere: nothing past where the origin itself ends.
- A skippable pointer in the opening's last step: "your own story starts with <giver>".

## Open questions for Ko Ko

1. Four class origins (above), or twelve, one for each path chosen at creation? My advice: four now; then each of
   the twelve paths gets one personal quest at level 30, at the Second Job, where the path is actually taken.
2. Should the origin replace The Road Out as the very first quest, or run beside it? I have it beside, so that
   every hero still learns from Wren that Husks get back up.
3. A different opening yard for each class (the first five minutes with Bram) is a larger piece of work; not in this
   proposal.

## As built (2.30.0)

- Pay per step is exp 0.5, 0.4, 0.6, 0.4, 0.7 of a level (2.6 levels' share in all) and 40, 50, 70, 60, 120 gold; a
  Fine helm at step 1 and a Fine chest piece at step 3; a ticket at step 4. Lower than the table above, so the first
  ten levels are not much quicker than they were.
- Step 3 is on Thistledown Meadow (eight of whatever walks there), because Spitters are one in six on the Greenwood
  Trail and eight of them would have been a wait.
- Step 1 has a small twist too (every kill quest has one): Warrior one parry, Archer two in a row, Rogue one riposte,
  Mage two caught by one skill.
- The Archer's first quest is Pip's (in Haven), so that every class's story starts inside the fence.
- The fourth step reads a glimmer: the old watch post, the toll-house and a standing stone on the Greenwood Trail, and
  the lookout oak on Thistledown Meadow. They stand for every class, as all glimmers do, and name nobody.
- The named Husks: the Relief (Shielded), the Horn-Caller (Swift), the Carter (Vampiric), the Lecturer (Reflective).
- Wiki: `wiki/stories.html` and `wiki/story-<class>.html`, written from the same data (`tools/site.mjs`).
- Checked by `test/origins.test.mjs`.
- Not built: a pointer in the opening's last step; the masters' greetings picking up the thread; the twelve paths'
  personal quests at level 30.
- The Rogue's quests are Sister Odile's and Pip's, and the Mage's are Ines's and Odile's (the proposal had Merrow and
  Aldo Vane): a shop is only a shop (2.5.2, `test/use.test.mjs`), so the two shopkeepers give no quests. Merrow and
  Aldo are spoken of instead. Ines keeps a second book, Occurrences, of every odd thing that has happened near the
  Mage; the standing stone is on her oldest roll, a surveyor's, as a red line under the road.
