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
| Dress | The clothes say the trade and the place |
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
| Old Peck, hewer | 4 | 4 | 4 | 4 | 3 | 4 | 4 | 3 | 3.8 |
| Suki, kite-maker | 4 | 4 | 3 | 3 | 4 | 4 | 4 | 3 | 3.6 |
| Ilka, quarrier | 3 | 4 | 3 | 4 | 3 | 4 | 4 | 3 | 3.5 |
| Sabine, once a court lady | 4 | 4 | 3 | 4 | 4 | 4 | 4 | 3 | 3.8 |
| Corra, net-mender | 4 | 4 | 3 | 4 | 4 | 4 | 4 | 3 | 3.8 |
| Abbot Ren | 5 | 4 | 4 | 5 | 4 | 4 | 4 | 3 | 4.1 |
| Daro, pilgrim | 4 | 4 | 4 | 5 | 3 | 4 | 4 | 3 | 3.9 |
| Hob, provisioner of Lampshaft | 4 | 4 | 4 | 4 | 3 | 4 | 4 | 3 | 3.8 |

They pass, but Style is 3 throughout: beside the painted Tripo bodies their skin and cloth are plainer, and it shows in the
portrait more than from the game's camera. The first cut of all of them failed on Face (2) and was made again twice.

Retired bodies used again (all with painted textures; Face 4, Style 5): Hesta (`x_marigold_ilse`, 4.4), Hesper
(`x_marigold_juni`, 4.3), Brock (`x_marigold_rowan`, 4.4), Tilde (`spec_leymage_magerun`, turned purple, 4.1), Bastian (`spec_bulwark`, dulled to
grey, 4.4).

Built, passed over, and not in the game: Captain Harrow, the lightkeeper's widow and Fern (their present bodies score higher
and no neighbour shares them), Hesper, Brock, Tilde, Bastian and Hesta (a retired body scored higher).
