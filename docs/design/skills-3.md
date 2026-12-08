# Skills, third pass: a mechanic of its own for each (from 1.36)

Ko Ko, 9 December 2026, 02:16: "now the skills are not unique enough. More variations in skills will be good, with
different indicators (add details to indicators like league skills) ... I think all the classes' skills can be much
better ... Bosses also can have unique attacks." Numbers are parked ("we can deal with the numbers later").

## How it is built

- `src/sim/signature.js`: a kit entry with `type: 'sig'`, `sig: <kind>`. `castSig` starts it; what flies is a projectile
  of kind `sig` (a server world sends it like any shot; `fx` names its look); `sigDelayed` is what lands later;
  `sigRecast` is a second press while `player.sigRe` stands. Numbers in `SIG`.
- `src/render/sigfx.js`: the look of each (`sigShotView`/`sigShotStep`), what each `sig` event draws (`sigEvent`), and
  the indicator drawn from parts (`sigAim`).
- `src/ui/aim.js` `sigParts`: the indicator of each, as lanes with edges, rings, discs and arrows. It shows what the
  skill will do: whom the kick will take and where they fly, who would die to the X, whom the shield strikes first
  and how far it can leap, where the phantom starts, the bullseye.
- `test/signature.test.mjs`: each does what its text says.

## Wave 1 (1.36): one or two per subclass, in the book's slots (Z X C)

| Subclass | Skill | Mechanic |
|---|---|---|
| Berserker | Send Off | kick one enemy through the rest: it flies 9 m; those it passes are struck and thrown down |
| Bulwark | Shield Toss | the shield strikes one, leaps to three more, flies home |
| Samurai | Sheathed Cut | a cut through the line; the wound opens when the blade goes home |
| Sharpshooter | Skyfall | an arrow from the sky a second later; double in the bullseye |
| Windrunner | Crosswind | a lane of wind for 4 s: cuts, slows, carries enemies along; she runs faster in it |
| Grovekeeper | Sap Gift | briars lash round her; an ally is given her health, doubled |
| Assassin | There and Back | a dash; her phantom makes the same run a moment later and stuns |
| Assassin | Death's Cross | an X that executes below a quarter; a kill readies it again |
| Shadowdancer | Hanging Blades | five blades out, hanging, then home to wherever she is |
| Shadowdancer | Moon Arc | a crescent on a curve, bowing to the other side each time, bursting where it lands |
| Pyromancer | Sun Wheel | a wheel of fire that rolls and burns; press again to burst it |
| Ley Mage | Ley Walk | under the ground: untouchable and fast; press again and the ground breaks |

Not in wave 1: the Frostbinder and the Corsair (their three are still shapes).

## Wave 2 (next)

- Frostbinder: a ring of icicles that closes inward (the edge cuts, the middle freezes). Corsair: a broadside called
  down a lane, shot by shot, from a ship that is not there.
- The second and third skill of each subclass that is still a shape (24 of the 36 are), and the four class skills
  each class shares.
- From Ko Ko's list, not yet used: taking an enemy's own skill for a while (the Ley Mage's or a mastery); a hold-to-
  dive that is truly held (Ley Walk is a second press).
- The body's own animation for each (they borrow the nearest move now), and painted icons for the renamed ones
  (Send Off, Shield Toss, Sheathed Cut, Skyfall, Sap Gift, Death's Cross, Hanging Blades, Ley Walk).

## Bosses (after wave 2)

Each road boss one attack no other has, telegraphed with the same parts (lanes, rings, a closing ring for the timing):
a cross of lanes that turns; a ring that closes with a safe gap that moves; a charge that leaves a burning lane; a
slam whose safe place is next to the boss; adds that must be kicked into the boss; a phase at half health.

## Asked on 9 December, 03:15 to 03:26, still to do (in this order)

1. **Skills for the open places on the bar.** The bar is Q W E R / A S D F / Z X C V. Today F is "use" and C is kept;
   the subclass's three are on D, Z, X. Ko Ko: "please also create skills to fill up the d and f key". So: two more
   skills of its own for every subclass (24), each a mechanic (new kinds first: a hook that pulls, a mark that
   detonates when struck again, a clone that repeats your next skill, a zone that reverses, a charge that carries an
   enemy to a wall, a totem that heals, a trap that chains, a swap of places). Then the book goes back to Z X C, the
   new two stand on D and F, and "use" becomes F only when nothing is near to fight (or moves: ask).
2. **The Warrior paths' W and R are too alike** (and other base kits): each path's W and R get a mechanic of their own.
3. **A form changes every skill**, not only Q W E R: in a form the class skills and the book reach further and gain a
   gimmick each (a second crescent, blades that hang twice as long and pull, an X that falls three times...).
4. **A guiding line at all times** to what can be done next (the main quest first; while it waits for a level, the
   nearest thing that gives experience), with a switch on the screen to turn it off.
5. Music for the maps from the pieces already fetched; the two Kenney packs that did not download.

## Enlightenment (Ko Ko, 9 December, 03:32) — proposal, to build next unless he says otherwise

"i am thinking of an enlightenment system in the game for unlocking certain skill slots, with good effects. I think we
can scrap the idea of having small simple skills as players will just not use them if they are too short ranged. This
is my suggestion please make changes depending on your judgement."

Judgement: agreed on both, and they solve the same problem (many buttons, few worth pressing).

- **Scrap the small simple skills.** These are the three each class shares (`src/sim/classskills.js`: Lunge, Rising
  Cut, Groundbreaker; Snap Shot, Pinning Shot, Scatter Shot; Flying Dagger, Whirl of Blades, Twin Fangs; Spark Lance,
  Flame Fan, Frost Ring) and the book's remaining shapes. Two of them sit on W and R today. Without them the kit's own
  four go back on Q W E R and the ultimate stays on T.
- **Fewer, stronger, each with a mechanic:** a subclass's signature skills on A and S (from the subclass at level 20),
  long-reaching and worth a key.
- **Enlightenment opens the rest:** three for each hero, at 40, 60 and 80 (the levels the skill book already planned
  its advancements for). Each is a short trial (what it is in the story is Ko Ko's), and each opens one place on the
  bar (D, then F, then C) with **a choice between two signature skills** for it (a choice that costs: the other is
  not yours unless you pay to choose again), and carries one strong effect of its own for the whole kit (for example:
  the first, every signature skill reaches a quarter further; the second, a signature skill that kills comes back
  half ready; the third, your form changes your signature skills too).
- So the bar grows with the hero: Q W E T at first, R at 15, A S at 20, D at 40, F at 60, C at 80, V with the gauge.
  "Use" leaves F then: right-click already talks; a key for it is to be chosen (ask).
- To make: 12 subclasses x (2 on A S + 3 choices of 2) = 8 signature skills each, 96 in all; 14 exist. Order: the
  mechanics first (about 30 kinds, shared with different looks where a mechanic suits two classes), then the trials.
- **Rules Ko Ko added (03:33, 03:34):** "every skill has to be worthwhile especially unlocked skills." And: "unlocked
  skills will not be lost from rebirth as well as other QoL. Rebirth is for players to enjoy growth again, while not
  being held back by QoL issues." So: an Enlightenment, the place it opened and the skill chosen there are kept
  through rebirth (stored with the account's hero, not with the level), as are the conveniences (the key layout, the
  guide's switch, waystones known, and whatever else is a convenience and not power: list them when building). What
  rebirth takes back is level, gear growth and the road, so growing is there to enjoy again.

## Decided by Ko Ko on 9 December, 03:47 (his words are in docs/design/overnight-2026-12-08.md)

1. The small shared class skills are removed **only once each subclass has signature skills on A and S**.
2. **F is "use" only when nothing is near to fight** (then it is the skill on F).
3. **An Enlightenment is a condition, not a trial of its own: it is met by reaching a level and beating a hard boss.**
   So: Enlightenment I = level 40 and the Warden beaten; II = level 60 and the Mycelord; III = level 80 and the
   Unmade's herald of that stretch (to choose: the hardest boss a hero of that level can be asked for; the Unmade
   herself is level 100). Each opens one place on the bar (D, F, C), a choice between two signature skills for it,
   and one strong effect for the whole kit. Kept through rebirth, with every convenience.
4. Every boss has a room of its own (1.38: nine done; the Deep's five and Caelum's four next).
5. Bosses speak before and during their fights (1.37: done, and the old lines are shown at last).
6. Recorded music everywhere (1.37: done), a clicked path stays up on the opening page (1.36.3: done).
7. "Please complete the rest of the not built yet list, on top of making every skill much better and unique."

## Where the signature skills stand (after 1.40)

Twenty-four, of the ninety-six the plan needs (eight for each subclass: two on A and S, and three choices of two).
Kinds in `SIG` (sim/signature.js): crescent, returning, xmark, phantom, kick, lifegift, leywalk, bounce, wheel,
sheathe, lane, skyfall, brand, plough, hook, chain, carry, gather, anchor, hound, gyre, totem, mine, tether. Every
subclass has two (so A and S can be filled for all twelve); each still has one shape skill left in its book.

Kinds not yet made (ideas, each to be given to the subclass it suits, never two alike on one bar): a clone that
repeats your next skill; a swap of places with an enemy or a mark; a truly held dive (hold to stay under, release to
strike); a trap that springs and chains to the next trap; a totem that
heals or shields those near it; a zone that reverses what flies through it; a steal of the last skill an enemy used;
a beam that grows the longer it is held; a volley whose arrows can each be sent again; a tether that pulls two
enemies together; a storm that follows the cursor; a wall that blocks shots; a second life for one blow.

Order of work: (a) two signature skills on A and S for every subclass, replacing the shape skills on b1..b3 first;
(b) Enlightenment and its three choices; (c) then the shared class skills go and Q W E R hold the kit again;
(d) forms change every skill (longer reach, one gimmick each); (e) the Warrior paths' W and R.
