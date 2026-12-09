# The Sharpshooter's wyrms: catch, raise, wear

Ko Ko's decisions (9 December 2026, 11:10, 12:16, 12:17), which this document only sets in order:

- A wild wyrm cannot be killed by accident: "let it live on 10% and become stunned instead". Then it is caught.
- "different rarity dragons, each with different effects when using dragon related skill".
- "Max-rarity of eternal dragon can be obtained by capturing all immortal rank dragons which will be much rarer and
  more powerful only found in high level maps (let players know where to find the drop table to let them decide
  where to farm)."
- Power: "the power budget of a weapon gear of their rarity (e.g eternal dragon gives eternity weapon power budget)".
- "Account tied, not lost after rebirth."
- Looks: the plain golden dragon is "okay for a base form"; tamed ones must be "more mythical (wings and other
  features)". He pasted five pictures as directions for the Immortal ones and one for the Eternal ("all can be merged
  to create eternal drake"), and: "I encourage you look for better designs that may fit better."
- "player can transmorg the dragons if they like a dragon design more while benefitting for eternal dragon stats".

The pictures are other artists' work: they are read for what kind of creature each is (feathered wings, a plumed
serpent, three heads, wings full of stars, a rose-gold sail-winged drake), and nothing of them is copied. The designs
below are ours, written from scratch (P14).

## The wyrms

Rarity: Common, Rare, Epic, Mythic, Immortal, Eternal. A wyrm's **effect** changes what her dragon skills do
(Circling Wyrm and its four chain reactions); rarity raises its numbers and its stats.

| Wyrm | Rarity | Effect on dragon skills | Found |
| --- | --- | --- | --- |
| Goldling (the dragon she starts with) | Common | none: the base form | hers from the start |
| Emberling | Common | bites 8% harder | Greenwood Trail to Warden's Keep |
| Fernwing | Common | Circling Wyrm lasts 1 second longer | Greenwood Trail to Warden's Keep |
| Stormwhisker | Rare | Wyrmfire reaches 1 more enemy | Frostfall Pass to Gloomcap Hollow |
| Rimefang | Rare | reactions slow what they strike by 25% for 2 seconds | Frostfall Pass to Gloomcap Hollow |
| Duskcoil | Epic | Wyrmbrand leaves 1 more Wyrmmark | Stormspire Cliffs, Obsidian Maw |
| Sunmane | Epic | Wyrm's Roar is 1.5 m wider | Stormspire Cliffs, Obsidian Maw |
| Glasswing | Mythic | every reaction's share is 10 points higher | Starfall Sanctum, Asterfell |
| Nightplume | Immortal | bites 25% harder, and each bite counts toward Wyrmmarks twice | World Tier III and up: Obsidian Maw, Starfall Sanctum |
| Dawnsail | Immortal | Wyrm's Roar is 3 m wider and its brood lasts 2 seconds longer | World Tier III and up: Stormspire Cliffs, Sunscar Dunes |
| Jadeplume | Immortal | Wyrmfire reaches 2 more enemies and leaps 3 m further | World Tier III and up: Greenwood Trail, Spitter Fen |
| Trine | Immortal | three heads: Circling Wyrm bites three enemies at once for full | World Tier IV and up: Asterfell, The Shattered Wilds |
| Starveil | Immortal | Circling Wyrm lasts 3 seconds longer; Wyrmbrand leaves 2 more Wyrmmarks | World Tier IV and up: Frostfall Pass, Caelum |
| The Evenstar Drake | Eternal | all five Immortal effects at once | not found: it comes when all five Immortal wyrms are caught |

## Looks (to be made; each is one straight body with wings spread flat, bent and flapped by the game)

- **Nightplume**: a slender black drake with feathered wings like a great raven's, each long flight feather tipped in
  ember-orange that glows; small swept horns; a long whip tail ending in a plume.
- **Dawnsail**: a rose-gold drake with tall sail-like membrane wings that shade from rose at the root to violet at the
  ragged trailing edge; a crest of spines down a long neck.
- **Jadeplume**: a jade-green serpent with a mane of gold-and-orange plumes behind the head and along the spine, and
  broad green feathered wings; a fan of plumes for a tail.
- **Trine**: a plum-purple drake with three necks and three horned heads, gold-yellow wing membranes and belly.
- **Starveil**: a deep-blue drake with white antlers and a white beard, long whiskers, and four translucent wings
  full of stars.
- **The Evenstar Drake**: black scales with a starfield in them, three crowned heads, feathered wings whose tips
  burn rose-gold, a plumed tail: one feature from each of the five.

## Rules

- **Meeting one.** Only a Sharpshooter meets them. On the maps in the table, each enemy she kills has a small chance
  to draw a wild wyrm out (Common 1 in 60 kills, Rare 1 in 150, Epic 1 in 300, Mythic 1 in 600, Immortal 1 in 1,500,
  at most one wyrm on a map at a time; a wyrm already caught does not appear again). It arrives with a cry and a
  banner, so it is never missed.
- **The fight.** A wild wyrm is an enemy of the map's level with about an elite's health. It cannot fall below 10%:
  at 10% it is **spent** (stunned for 12 seconds, on the ground). No damage kills it.
- **The catch.** Cast Circling Wyrm on a spent wyrm: her own dragon circles it and it is hers. If the 12 seconds run
  out it flies off (and may be met again).
- **The Roost** (a page of its own, from the pause menu and from the passive strip): every wyrm as a card (caught, or a
  silhouette with where to find it and the odds: the drop table Ko Ko asked for), the one **equipped** (its effect and
  stats), the one **worn** (its look: any caught wyrm's look over any equipped wyrm's power), its level and what it eats.
- **Raising.** Levels 1 to 30, by feeding scrap and Wishdust (what a hero already has too much of). A wyrm at level 1
  gives half its stats; at 30, all.
- **Stats** (the budget of a weapon of its rarity, as attack damage; my reading, to be tuned against real weapons):
  Common 3%, Rare 6%, Epic 10%, Mythic 15%, Immortal 22%, Eternal 30%, at level 30.
- **Whose.** The account's: `account.wyrms { caught, levels, equipped, look }`, carried like the Wishing Shop's
  things, untouched by rebirth; only a Sharpshooter's kit uses them.

## How it is built

- `src/sim/wyrms.js`: the table, the odds, `wyrmMethods` (meet, spend, catch, feed, equip, wear, the stat line in
  `recalcStats`, the effect read by `sim/chains.js` and the `hound` code in `sim/signature.js`).
- The wild wyrm in the world: an enemy definition `wyrm` (an elite's numbers, a bite and a tail sweep that show their
  wind-up), drawn with the bending body (`wyrmBody`, `wyrmBend`) instead of a rigged model.
- Wings: a winged wyrm's model is made straight with its wings spread flat to both sides. `wyrmBody` already knows
  every vertex's place across the body; vertices beyond the body's own half-width are the wings, and they are turned
  about the line where they join it, more toward the tip, for a wingbeat.
- Tests: the odds table sums; a wyrm cannot die; it is spent at 10%; Circling Wyrm on a spent one catches it; the
  catch is the account's and survives a rebirth; an effect changes the reaction it names; the look is independent of
  the equipped wyrm; the Eternal comes with the fifth Immortal.

## Cost

Six winged models at 30 Tripo credits each: 180 credits. Ko Ko said yes (9 December 2026, 12:35); made in models.yml
run 48229728470, in the game from 1.62 (about 385 credits are left).

## Built (1.62)

- The six winged bodies, the wing-beat (root hinge and a later bend toward the tip, the wing carried whole by the
  shoulder), the wider ring a winged one flies, the Roost's looks changing the body, and wild wyrms drawn as themselves.
- (1.63.1) The look worn is sent to the other players, and a wild wyrm's bar carries its name.
- Not yet: a wyrm of its
  own for each of the other eight (they tint the base body); a hand-made skeleton if the two-joint beat reads stiff.

## The hunt, rebuilt (1.65)

Ko Ko (9 December 2026, 23:29): "Immortal dragons need better spawn area. making dragons have a smaller chance to
spawn everywhere else, with the highest in their dedicated map. Farming for dragon is boring right now. The grind for
them must be fun, with the dragon reward as a side bonus." Also: wild dragons boss size with strong attacks; a tip to
press the key when one can be caught, with an animation and celebration; feed with a rarer resource; ways to track
them (the guide leads to the best map, enemies are marked); rates phrased as a default everywhere with enhanced rates
on certain maps; a big announcement before one spawns; the look worn changes with the dragon.

What replaced the rules above (the numbers live in `WYRM` and `WYRM_ODDS` in `src/sim/wyrms.js`):

- Meeting one: any map, base rate by rarity; five times on its own maps. A tracked wyrm also comes by sign (kills,
  and sign-bearers worth ten), for certain when the meter is full. A warning of six seconds, then it lands.
- The fight: boss size (2.6 times hers), five telegraphed attacks, health and blows measured against the map's own
  enemies as they stand. Still cannot be killed; spent at a tenth for 14 seconds.
- The catch: a prompt with the key; a last flight into the light, a burst, a fanfare. A chest and Ember Plums
  always; one already hers can come back and is calmed for the same pay.
- Raising: Ember Plums (from sign-bearers and from every wild wyrm), not scrap and Wishdust.
- Planned with fishing: fish will be a second thing a wyrm eats.
