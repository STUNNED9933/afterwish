# Afterwish — Chapter 2 in the first world (top-down)

Decided 30 Nov 2026 (Ko Ko): the over-the-shoulder Lacuna page was too hard to make work well with a highly
automated workflow, and the game is about fun more than realism. Lacuna's story moves into the first world's
top-down game. Supersedes the build plan in `chapter-2.md`; that file's story decisions still stand except where
this one says otherwise.

| Question | Decision |
| --- | --- |
| Hero's power in Chapter 2 | Keeps hero, level and gear. The crossing takes memory, not strength. Opens after all four Granted; tuned for endgame heroes |
| lacuna.html | Frozen and unlinked: stays online at its address, nothing links to it, no more work |
| Chapter 1 rework | Words only: signs, lines, quest text, lore pages, boss lines. Maps, bosses, quests and mechanics stay |
| Telling the story | Portrait dialogue (a face, a name, the line) and barks in play. No 3D cutscenes |
| Item icons | Painted, detailed icons drawn in code; Immortals each their own picture; Eternals an animated frame |

## Chapter 1, reworked to the agreed prequel (the fall of Votum)

What changes in the words (the rest already agrees):
1. **Votum** is named: the old world; Asterfell is its last bright kingdom.
2. **No kingdom-wide fever.** Maren kept Asterfell at peace. Only the child sickened, and no physician could find
   why: the court's greed and jealousy, aimed at the heir, made it sick (in Votum, wanting is never only a thought).
3. **The burst.** The star's answer made the child the pinnacle of wishes; the sick child could not hold it, and it
   came down the mountain as light in one night. It would have killed everyone; the wish forbids anything she loved
   being taken, so they were not taken: they stayed, and wore out (the Husks).
4. **The Primordials** grew over generations from Votum's desire and malice (Wanting, Ending, Forgetting, Growing,
   Remembering, Enough). The star is the one that came down.
5. **The Granted** drank from the Primordials long ago and rose. A queen they could not move was in their way: they
   fed the court's wanting on purpose until it reached the cradle. (Told in Tobin's sealed notes and Caelum.)
6. **The Unwish, made plain.** The wish holds on to you, the thing she loved most. It lets go only if you give it
   back: at the Starwell, ask for nothing kept for you. Then everyone it held can rest.

## Chapter 2: Lacuna (top-down)

The crack on the Verge opens once all four Granted have fallen. Stepping through: the Tear Glade, in Lacuna.
Lacuna maps have their own row on the Waygate. Story told to "you"; the Hounds call you nothing in particular: you are an amnesiac stranger (1.9.22: no nickname; the Hounds are guides and mentors who show you around and help you get stronger, not a family that takes you in) (no pronouns, as
the hero may be any class).

Names kept apart from Chapter 1: Lacuna's Magistra Odile becomes **Magistra Corve**; the Silver Sash's Wren becomes
**Linnet**.

### Maps
| Map | Kind | Foes | Boss |
| --- | --- | --- | --- |
| The Tear Glade | forest, the tear at its heart | ashen wolves, wolves | Vesper of the Unbound (quest 6) |
| Sunmere | safe town (KayKit houses), the Guild and Telling Glass, the Hounds' house | none | none |
| The Brightwater Road | meadow and river | thornhogs, wolves | none |
| Cairnfold Hills | rocky hills | cairn golems, ashen wolves | the Walking Cairn (contract) |
| The North Watchtower | ridge at dusk, the circle | Unbound thralls, acolytes, ashen beasts | the Acolyte at the circle (end of Act I) |

### Main story
| # | Quest | Goal | Beat |
| --- | --- | --- | --- |
| 1 | Through the Crack | Survive the glade: put down ashen wolves | White fog; the Iron Hounds come running |
| 2 | The Road to Sunmere | Reach Sunmere | Rowan: "the stranger" for now; a room at the Guild hall, the Hounds will help |
| 3 | Someone Must Be Looking | Ask the watch, the temple, the records hall and the Guild | Nobody comes; they keep you |
| 4 | Days with the Hounds | Ilse's herbs (thornhogs), Rowan's run (Cairnfold), Sorrel's lesson (the tear) | Attachment, teasing |
| 5 | The Telling Glass | Magistra Corve at the Guild | Three, no element; the black line |
| 6 | When It Counts | A year on: the glade; defeat Vesper | Ilse dies taking the blow; the Link wakes; Vesper falls |
| 7 | Word Gets Around | Three contracts | All ashen; Guild rank by deeds |
| 8 | An Invitation | A letter signed T.; break the wards at the watchtower | Something vast looks; Thessaly and the Ninth Hand. End of Act I |

## Gear look (League-style)
Square painted icons on a dark tile: a lit, shaded object, a rarity frame, a soft background glow in the
rarity's colour. Immortals each a bespoke picture; Eternals white and red with an animated frame.

## Status (built 30 Nov 2026, 1.7.0 to 1.7.5)

- **Chapter 1 retold** (words only): Votum named, the court's malice (fed by the Granted) made the child sick, the
  burst made the Husks, the Granted's origin and part, the Unwish explained plainly; the journal's **Story so far**
  tab tells the whole tale in plain words as the hero reaches it. The settler Maren is Mira now.
- **Chapter 2 maps:** the Tear Glade, Sunmere (shared hub online), the Brightwater Road, Cairnfold Hills, the North
  Watchtower (its tower), the Tear (Vesper, by the Waygate once the Telling Glass is done). World Tier V floor, plus
  `LACUNA_POWER` (x400 health, x4.5 damage) so a hero in Eternal 10 takes one to two minutes over a boss.
- **Way in:** Wren's quest *The Crack in the Air* after Caelum; the crack on the Verge opens into the glade.
- **Main story:** twelve quests (`l_wake` to `l_letter`), story moments in portrait dialogue at the turning points
  (`MOMENTS`), greetings that follow the story (`greetBy`).
- **Side stories:** Tam and Elsie (the `find` goal), The Silver Sash, Sorrel's Notebook, Flowers for Ilse, Dear
  Hesta, The First Unwritten Contract; repeatable A Guild Contract.
- **People:** the Iron Hounds, Magistra Corve, Linnet and Dace, Thessaly, Captain Harrow, Hesta, Tam and Elsie, in
  the Lacuna models; portraits in `assets/portraits` (tools/models/portraits.py).
- **Music:** Lacuna's themes on its maps; Vesper's on his fight.
- **Gear:** painted icons for every item (`paintedIcon`), the Eternals' own eight pictures, Immortals tinted and
  badged by the wearer's subclass; the picture in the tooltip.

## 1.8: worlds apart (built 30 Nov 2026, 1.8.0 to 1.8.2)

- **Arriving weakened.** The crossing takes most of the hero's strength: 12% on arrival (`LACUNA_MIGHT_BASE`), a
  little more with each Act I step (`LACUNA_MIGHT`, up to 45% after the Telling Glass), and all of it at once when
  Vesper falls below half and Ilse steps in front of his blow (`p.lacunaSurge`, the `l_vesper:surge` moment).
  Lacuna's foes scale to match (to the 5/8 power of it, so a weak hero still has a real fight). Votum is untouched:
  the strength is "on the other side of the tear" (Sorrel says so in Sorrel's Lesson). The Hounds now find a
  weakened stranger, not a child: every kid line is rewritten (Juni, Hesta, Harrow, the watch roll, the records hall,
  the Guild board, the moments).
- **Beyond (levels 101 to 200).** After An Invitation (`l_letter`), EXP in Lacuna fills `p.beyond` (shown as level
  100 + Beyond). Each: +2% damage, +1% health, one Beyond point for a skill rank past 20 (to 45, damage only).
  Lacuna's foes rise 1.2% health and 1% damage a level. Rebirth starts Beyond over. Three bosses as Thessaly's
  unwritten contracts (`l_beyond1` to `l_beyond3`): the Ash Mother (150, the Ash Den), Marshal Ondra (175, the Ash
  Court) and What Looks Back (200, the Broken Circle). Ranks past 20 cast with violet rings and sparks that grow every
  five ranks (`beyondFlourish`).
- **Dimension Step (V).** The limit break, after Ilse falls: a gauge filled by fighting and parrying; time stops,
  strings to every foe within 14 m, the hero steps between them, and every cut lands at once (`limitBreak`,
  `stepLimit`, `CONFIG.LIMIT`).
- **The crack is violet on both sides; skill indicators are per slot** (Auto, Always, Never).
- **Hills** (drawn only, docs/design/elevation.md) and **each town its own look** (`src/render/towns.js`).

## 1.8.7: the Unbound

- Ilse no longer dies. The surge beat is Vesper tearing the rift open at half health (`l_vesper:surge`): the Unbound
  army and What Looks Back are seen behind it, five Unbound come through, and the hero's strength returns through the
  open tear. `l_flowers` is now *Six Steps*, `l_hesta` is Ilse's letter (giver `ilse`).
- Villains have `cunning` (defs.js, end): early or held blows, feints (`e.feintAt`, a `feint` event), shorter pauses.
- Lacuna's foes follow the hero's power (`p.powAd`, `p.powHp` against `CONFIG.LACUNA_REF`), and its bosses' adds
  carry the camp's power (`e.campHp`, `e.campDmg`). `LACUNA_POWER` is 440 health and 5.6 damage.

### Open, for Ko Ko
- Act II of Chapter 2: designed and built 2 Dec 2026 (1.10): see `chapter-2-act-ii.md`. What follows were the threads
  left for it; Act II answers the white cloth and keep, the birds that won't sing, and the crown under the mark.
- (was) Act II of Chapter 2: not designed yet. Threads left open for it: the white cloth and the keep of white stone (a
  memory of Votum), the crown under the Unbound's mark, the place where the birds won't sing, what looked through
  the wards, and whether the tear is a wound on the hero.
- The Iron Hounds do not fight beside you in the top-down game (they did on the over-the-shoulder page).
