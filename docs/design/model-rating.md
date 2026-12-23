# Rating a model before it goes in the game

Ko Ko, 23 December 2026: "you can ask opus 5.6 to generate these models and with our own rating, check if they do look
good or not. otherwise you can recycle the old models we generated from tripo in the past but not used."

Rate from three pictures: a render, the talk-panel portrait (about 320 px), and the real game from its own camera.
Each line 1 (bad) to 5 (as good as the best in the game).

| | What to look at |
|---|---|
| Shape | Who it is can be told from the game's camera (about 28 m up): hat, build, what they carry, main colours |
| Body | Grown proportions beside the town's other people; nothing too thin, too long or lopsided |
| Face | Eyes, nose, mouth and hands well formed, a look on the face; in the portrait too |
| Dress | The clothes say the trade and the place, and cover: no bare midriff or low neckline (the game is wholesome) |
| Colour | Sits with the town; tells them from their neighbours |
| Mesh | No holes, spikes or parts through one another |
| Moves | Stands, looks round and nods without tearing, feet on the ground |
| Style | Beside the heroes and the townsfolk it looks from the same game |

**Pass:** an average of 3.5 or more and no line under 3. Files over 700 KB fail whatever the score. When a body the game
already has scores higher for the same person and is not already another person in the same place, use that one.

## 23 December 2026 (rated by the agent that made them, from the sheets named in the commit; not by a second pair of eyes)

Built for the person (tools/models/kit/folk.py):

| Person | Shape | Body | Face | Dress | Colour | Mesh | Moves | Style | Average |
|---|---|---|---|---|---|---|---|---|---|
| Mira, lampwright (`maren`) | 4 | 4 | 3 | 4 | 4 | 4 | 4 | 3 | 3.8 |
| Liesl, gardener | 5 | 4 | 3 | 5 | 4 | 4 | 4 | 3 | 4.0 |
| Old Ysolde, the teller | 4 | 3 | 3 | 4 | 4 | 4 | 4 | 3 | 3.6 |
| Hobb, angler | 5 | 4 | 4 | 5 | 4 | 3 | 4 | 3 | 4.0 |
| Wenna, beekeeper | 5 | 4 | 3 | 5 | 4 | 4 | 4 | 3 | 4.0 |
| Ide, tarn fisher | 4 | 3 | 3 | 4 | 4 | 4 | 4 | 3 | 3.6 |
| Kesh, clan-mother | 4 | 4 | 3 | 4 | 4 | 4 | 4 | 3 | 3.8 |
| Ilka, quarrier | 3 | 4 | 3 | 4 | 3 | 4 | 4 | 3 | 3.5 |
| Sabine, once a court lady | 4 | 4 | 3 | 4 | 4 | 4 | 4 | 3 | 3.8 |
| Corra, net-mender | 4 | 4 | 3 | 4 | 4 | 4 | 4 | 3 | 3.8 |
| Daro, pilgrim | 4 | 4 | 4 | 5 | 3 | 4 | 4 | 3 | 3.9 |

They pass, but Style is 3 throughout: beside the painted Tripo bodies their skin and cloth are plainer, and it shows in the
portrait more than from the game's camera. The first cut of all of them failed on Face (2) and was made again twice.

Retired bodies used again (all with painted textures; Face 4, Style 5): Hesta (`x_marigold_ilse`, 4.4), Hesper
(`x_marigold_juni`, 4.3), Brock (`x_marigold_rowan`, 4.4), Tilde (`spec_leymage_magerun`, turned purple, 4.1), Bastian (`spec_bulwark`, dulled to
grey, 4.4).

Built, passed over, and not in the game: Old Peck (3.8), Suki (3.6), Abbot Ren (4.1) and Hob (3.8) passed, but the painted
body each already wears scores higher (4.3 or so) and nobody in the same town shares it. So also Captain Harrow, the lightkeeper's widow and Fern; and Hesper, Brock, Tilde, Bastian and Hesta (a retired body scored higher).

## Armour (23 December 2026)

Same scale and pass mark, with the lines that fit a suit. Rated by the agent that made it, from "Armour family 1 - before and
after" (level 50, one subclass and one body per class, in the real game); not by a second pair of eyes.
Silhouette: the class can be told from the game's camera. Cover: adult and covered. Tier: tier and rarity still read.
Clip: nothing through the body or weapon. Style: from the same game as the hero.

| Family 1 (tiers 10 to 50) | Silhouette | Build | Cover | Tier | Clip | Style | Average |
|---|---|---|---|---|---|---|---|
| Before: the same bands on every class | 2 | 2 | 3 | 4 | 4 | 3 | 3.0 |
| Warrior: ridged helm, breastplate, tall greaves | 4 | 4 | 5 | 4 | 3 | 4 | 4.0 |
| Archer: feathered cap, laced jerkin, one shoulder | 3 | 4 | 5 | 3 | 3 | 4 | 3.7 |
| Rogue: hood, banded wrap, blades at the shoulder | 4 | 4 | 5 | 4 | 3 | 4 | 4.0 |
| Mage: tall hat, mantle, tabard | 5 | 4 | 5 | 4 | 3 | 4 | 4.2 |

It passes and beats what was there, except on Clip, where the old bands, being small, had less to go wrong. The archer gains
least: her leather is darker than the old white breastplate, so she stands out less from the game's camera.
Measured on both bodies of each class in 13 states: the worst point where body rises past armour averages 4 cm a state and
is 11.6 cm at most (upper arm under a piece hung from the collarbone, a handful of points; about 2.6% of points in all).
Against the bare body, armour deepens arm contact by up to 4.3 cm (warrior laughing) and weapon contact by up to 3.2 cm.
Looked at again after the tag: the rogue's hood ran open too far up the crown and read as a hole from above; closed lower.

| Family 2, "Runewarden" (tiers 70 to 100) | Silhouette | Build | Cover | Tier | Clip | Style | Average |
|---|---|---|---|---|---|---|---|
| Before: the same bands on every class | 2 | 2 | 3 | 4 | 4 | 3 | 3.0 |
| Warrior: winged helm, chevron plate, tabard | 4 | 4 | 5 | 4 | 3 | 4 | 4.0 |
| Archer: circlet with ear plumes, scaled jerkin | 3 | 4 | 5 | 4 | 3 | 4 | 3.8 |
| Rogue: masked hood, crossed straps, coat tails | 4 | 4 | 5 | 4 | 3 | 4 | 4.0 |
| Mage: moon crown behind the head, pointed collar | 5 | 4 | 5 | 4 | 3 | 3 | 4.0 |

Rated from "Armour family 2 - before and after" (studio, both rows under one light). Measured at tier 100 as family 1 was:
body past armour 4.6 cm a state on average, 12.5 cm at most (mage laughing; the same few points at the collarbone), 2.5% of
points; arm contact up to 3.2 cm deeper than on the bare body, weapon contact up to 4.8 cm (warrior clapping). On short hair
the mage's circlet stands a little off the back of the head.

| Family 3, "Dawnfeather" (tiers 120 and 140) | Silhouette | Build | Cover | Tier | Clip | Style | Average |
|---|---|---|---|---|---|---|---|
| Before: the same bands on every class | 2 | 2 | 3 | 4 | 4 | 3 | 3.0 |
| Warrior: winged helm, folded wings at the shoulders | 5 | 4 | 5 | 4 | 3 | 4 | 4.2 |
| Archer: antlers, one feathered shoulder | 5 | 4 | 5 | 3 | 3 | 4 | 4.0 |
| Rogue: finned hood, draped cowl | 4 | 4 | 5 | 4 | 3 | 4 | 4.0 |
| Mage: tall crown, sun clasp, long coat panels | 4 | 4 | 5 | 4 | 3 | 3 | 3.8 |

Rated and measured as family 2, at tier 140: body past armour 4.6 cm on average, 12.5 cm at most (archer laughing), 2.5% of
points; arm contact up to 3.8 cm deeper than on the bare body, weapon contact up to 4.1 cm (the mage's staff, walking).

| Family 4, "Emberthrone" (tiers 160 to 200) | Silhouette | Build | Cover | Tier | Clip | Style | Average |
|---|---|---|---|---|---|---|---|
| Before: the same bands on every class | 2 | 2 | 3 | 4 | 4 | 3 | 3.0 |
| Warrior: horned helm, banded plate, half cape | 5 | 4 | 5 | 4 | 3 | 4 | 4.2 |
| Archer: horned hood, scales, leaf collar | 5 | 4 | 5 | 4 | 3 | 4 | 4.2 |
| Rogue: masked hood with back fins, crossed coat | 4 | 4 | 5 | 4 | 3 | 4 | 4.0 |
| Mage: crown of flames, flame collar | 4 | 4 | 5 | 4 | 3 | 3 | 3.8 |

Rated and measured as family 2, at tier 200: body past armour 5.3 cm on average, 14.9 cm at most (archer laughing), 2.8% of
points; arm contact up to 3.8 cm deeper than on the bare body, weapon contact up to 4.6 cm (the mage laughing); the warrior's
helm meets his collar by 8.2 cm in one deep lunge. The busiest family and the one nearest the limit on clipping.

### Clipping, looked at again (23 December, evening)

Plates over an arm or shin now turn with it, the skin and the costume's stiff cape move with the plates that cover them
(armour.js pinSkin), and the back rim of a helm eases onto the neck. No shape was made smaller. **Clip goes from 3 to 4 for
every class in all four families**, so each average above rises by 0.17. Rated by the agent that made them, from the
measurement and one sheet of the worst poses.

The measurement itself was wrong before: it left out some covered points, so the figures in the sections above flatter the
first version. Both versions measured again, the same way (8 heroes, 13 states each; the armpit left out in both, where the
arm only swings away from the side):

| Tier | Body past armour, mean of each pose's worst point | Worst point of all | Poses with a point over 5 cm | Helm into collar, worst |
|---|---|---|---|---|
| 50 | 4.4 to 2.6 cm | 11.6 to 4.5 cm | 40 to 0 of 104 | 6.4 to 2.2 cm |
| 100 | 5.1 to 2.5 cm | 12.5 to 7.0 cm | 52 to 1 | 6.4 to 2.4 cm |
| 140 | 4.8 to 2.7 cm | 12.5 to 5.9 cm | 40 to 2 | 6.4 to 2.6 cm |
| 200 | 5.7 to 2.5 cm | 14.9 to 6.5 cm | 51 to 1 | 8.2 to 2.7 cm |

The aim was a mean under 2 cm and no point over 5: not reached. Hands and weapons against the hips are as they were (up to
4.8 cm deeper than on the bare body; the mage's staff against her boot at tier 50 is 1 cm worse): that is in the poses.
