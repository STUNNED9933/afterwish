# Who everyone is (2.77.0)

Ko Ko, 27 December 2026: "Please make a background for all NPCs (accents [based on region or place of origin], backstory, motives etc) using the story, and make the dialog from their perspective (don't need to
squeeze all info for players, just subtle hints is enough or mannerism) ... The story should have very deep depth but it should not be hard to understand the shallow overview of the story for the majority of the
player base who do not care to read into it so much."

## The story, for somebody who reads nothing

1. Nineteen years ago, a star fell on the mountain.
2. Someone up there made a wish on it.
3. Nobody has been able to die since. The Husks are people who should have been allowed to stop.

The opening says exactly those three lines. Everything else is depth: the wish was a mother's; the child was you; somebody at court wanted that child dead; and something under the mountain was feeding that want.

## What was wrong with the old lines

- The old guide (`voices.md`) asked for fewer lines beginning with "I". Everyone lost their subjects instead: "Carried you down that mountain, I did." "Went cold this morning." It read as a telegram, and every
  person in the game sent the same telegram.
- Nearly every speech ended on a quip or a saying. One person like that is a character. A hundred is a machine.
- Jokes leaned on things the player had never seen (the beet juice, the parrot, the goat).

## The rules now

1. It makes sense to somebody who knows nothing.
2. Whole sentences, to the person in front of them. What to do comes first, plainly. Who they are is in how they say it.
3. They stop when they have said it. No quip, riddle or saying to end on.
4. They want something. It shows now and then, and is not explained.
5. An accent is a word or two and a rhythm, never a spelling. If a player has to read a line twice, the accent is too thick.
6. Two people in the same room do not sound alike. Check by covering the names.

### What still sounded like a machine (28 December)

Ko Ko read the first record of `reveal.md` and said it "felt really AI, but i couldn't point out exactly why", then changed it until it did not. Between his version and mine:

- **Sentences joined.** "Tomas put his report up this morning. He says the check..." became "...this morning and says the check...". Mine were all short, all the same length, each with a full stop. People run on, and
  then stop short.
- **Feeling let in.** "That isn't true" became "That's absolutely not true"; "I deleted it" became "immediately deleted it". A plain statement of fact reads as a report. People exaggerate a little when they mind.
- **Never "I'd" for "I had"**: nobody says it (`test/voice.test.mjs` looks for it). "I'd like" is fine.
- **Fewer commas**, and "that's not" sooner than "that isn't".
- **Ordinary phrases.** "At the end he said" became "he finished off by saying"; "I'm going to lunch" became "I'm off to lunch". A phrase people really say beats a tidy one.

Then he read seven samples, one feeling each (28 December, 00:20), and said:

- **Never be cruel about somebody who is hurting**, even in private ("I've never even liked him" about a man in tears). We stop caring for whoever says it. Guilt is worse when the wronged person is kind to you.
- **Thanks must carry the weight of what was done.** Name it, say what it meant, then want to give something back. Awkward is fine; stingy is not.
- **A feeling leads to something they do next.** Merrow gets four bottles he will not admit to; in the morning Odile's roof is mended. "These are the type of emotional developments that people love to read about."
- **Being corrected**: first they argue, then the feeling, then they ask about it. They do not thank you, praise being corrected, or give you a job. If a line is there to teach the player, it shows ("we are trying to push our
  agenda too hard").
- **First: what is this person feeling at this moment?** Of everybody in the line, and everybody it mentions (Ko Ko, 28 December, 01:01: "please try to keep in mind all the mental states of the characters mentioned in the dialog").
  Somebody in tears is drowned in his own sorry and thanks nobody. Somebody grieving is not happy; an old friend sees through a brave face. Somebody whose roof was mended while she slept under it asks how.
- **A reward fits the deed.** A small service for something that meant everything reads as an insult. In the game it must really be strong, for its level and a good while after.
- **Nobody dies here, so never say they risked their life.** What there is to be afraid of is getting back up as nobody.
- **A question needs somebody it is plainly put to.** An out-of-nowhere "Are you hungry?" sounds like a ghost.
- **No fools.** A bumbling character is only loved once players have seen them be brilliant.
- **A reason to have kept a secret must be one we would accept.** Fear of losing somebody, not that they looked happy.
- **The player is a prodigy, and the teachers know it** (Ko Ko, 28 December, 01:10: "I wanted the players be seen by their tutors as unprecedented prodigies"). No teacher or master talks down to them, even kindly. The praise
  names what they did and what it cost the one speaking ("It took me four years to hold a flame that steady"), and it comes from people who do not praise: masters, veterans, rivals. Shopkeepers and neighbours stay ordinary with
  them, or it means nothing. And it is a clue: nobody learns that fast, and there is a reason why this one does.
- **People are impressed in their own ways**: a teacher is proud, a friend calls you a show-off, a rival goes back out to practise.
- **Speak the age in the picture.** Pip is about ten. He can read.

So: vary the length, join what belongs together with *and, so, but, because*, let them mind about things, and use the words somebody would say across a table. Still each in their own way: Isao and Sigrun stay
clipped on purpose, and stand out more for it.

## The sixteen teachers

Each fought, and stopped. Elder Wren asked each of them to keep an eye on you. Every one of them was somewhere on the night the star fell, and none of them has got over it.

| Path | Who | From | How they talk | The night the star fell | What they want |
|---|---|---|---|---|---|
| Berserker | Tollan, led the Red Tally | The border country | Blunt, short, gives orders; kind only in what he does | His company was on the pass. He had gone down to argue about pay. | For one person to use the red and stop in time |
| Bulwark | Sir Wilmot Greave, knight of the Keep | Asterfell's court | Formal, courteous, worries whether you have eaten | Captain Aldric had sent him home with a bad knee | To see his friends relieved of their watch |
| Samurai | Isao, duellist | Kiyora, islands across the sea | No contractions. Short whole sentences. Asks you to sit. | He was to fight the Queen's champion in the morning | He no longer knows, and that troubles him |
| Sharpshooter | Brenna Holt, wall archer | Harrowgate | Chatty, warm ("love"). Nearly blind, so she asks you to describe things. | On the wall. The light took her eyes, slowly. | To see one more thing clearly |
| Windrunner | Dell Harrow, courier | Low Marren | Quick, runs on, always leaving | Last out of the Keep, with a letter "to the one who carries my child" | To deliver it |
| Grovekeeper | Una Thorne, warden | The Greenwood | Soft, "my love". Trees are neighbours to her. | Asleep. In the morning nothing in the wood was rotting. | For something new to grow |
| Assassin | Silas Crane. Sells cheese. | He will not say | Exact, polite, low. Never raises it. | He had been offered money for a child's name, and handed it back | To know who they hired instead |
| Shadowdancer | Lucan Vey, the Queen's spymaster; ran the dancers his spies hid among | The capital | Educated, courteous, dry. Notices everything about you. | He had missed the plot against the Queen's child | To keep watch over you. He has, for nineteen years. |
| Corsair | Captain Tobias Wrack | The river mouth | Loud, generous, bets on everything ("sailor") | His ship went down with everyone aboard. Nobody dies now, so they are walking home along the bottom. | His crew back |
| Pyromancer | Agnes Pyke, battle mage | A school that closed | Grandmotherly ("dear"), makes too much toast | At home, banking the fire | To teach one person to put a fire out |
| Frostbinder | Sigrun Frey, lieutenant | The high pass | Reports. No contractions. There is always soup. | She came down for help and left her garrison to hold the door | For somebody to go back up |
| Ley Mage | Isolde Marr, army surveyor | The survey office | Precise, honest to a fault | Every line she had mapped moved | To know why they point at you now |
| Whalesinger | Morwenna Teague | Teague's Harbour | "My lamb". Sings under her breath. | Ringing the harbour bell | To hear him answer again |
| Soulstitcher | Dorcas Finch, surgeon | The field hospitals | Brisk. Gives instructions. Feels you not eating. | Operating | To stop being frightened of what she will find on the pass |
| Dawnwing | Piers Holloway, mountain rescuer | The hill farms | Steady, "aye", "folk", "lass" | Holding a rope | To say "that's enough, sit down" in time |

Silas and Lucan live four doors apart. Each knows exactly what the other was. Neither has ever mentioned it. If you play both paths you will notice that the money Silas handed back is the plot that Lucan missed.

## Haven

- **Elder Wren.** Your mother's nurse, who carried you down. Country warmth, "love". She tells you the truth late, and hates herself for it. Wants: you, alive, and not angry with her.
- **Bram.** Smith. Plain and steady. His brother Edric is still on watch in the Keep. He says "don't tell me", and means "tell me".
- **Sister Odile.** Herbalist, Tobin's apprentice. Dry about bodies, never about Tobin. Wants: to be told she was right to leave.
- **Ines.** Keeper of the rolls. Formal; no small talk; frightened by anything she cannot write down. Wants: nobody forgotten.
- **Pip.** About ten, and he can read. Says what he sees. Counts things. Wants: his da to look at him.
- **Neve.** Was a snow rabbit. Literal, a little puzzled by people. Wants: to be allowed to stay.
- **Merrow** proud, short of money. **Aldo** in love with books and scared of stairs. **Crake** carried other people's packs for eleven years. **Hobb** fishes, and misses birds. **Wenna** speaks quietly because of the bees.
- **The Masters.** Dame Ysolde trained the Queen's guard, and corrects your stance before she says hello. Kestrel Vane watches from roofs, and once missed three times. Sable was caught once, by the Queen. Halvard is
  very old and very patient, and regrets a student.

## The towns

Charwick keeps burning charcoal for a Keep that stopped answering: tired, decent, proud of small work. Hearthstead calls everyone "guest" and shares one fire. Saltgate apologises before it does business, and counts
everything. Lanternrest talks quietly, because sound carries. Windbreak shouts, then says sorry. Last Light was told to watch, and nobody ever told it to stop.
