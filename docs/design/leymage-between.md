# The Ley Mage, reworked: a mage of the Between

Ko Ko, 24 Dec 2026: "the lay mage skill effects are too weak. i want her theme to be like a space manipulating mage,
with dark themes of working with different dimensions. an example chance will be her z skill, where she should sink
into another dimension while the skill is held, and come out dealing massive damage ... her lay spells should be easy
to see and have good QoLs. most of her skills need improving to fit a darker dimensional attack theme. i want her ulti
to bring her to a dark spectral form ... with access to new skills. I think generally the mage's r skill is very lame
and players will lose excitement to get new skills with lame skills from certain jobs."

**Status (24 Dec, 2.34.0): the sink is built as Undertow (README). The rest is still a proposal.**

**Correction.** The "Key" column below is the game's *slot* letters, not the keyboard. On the default keys: slot `z`
(Ley Lance) is the **W** key, slot `x` (Ley Fan) is **R**, slot `r` (Cataclysm, the form) is **T**, slot `w` (the
Circle) is **A**, and slot `b3` (the sink) is already **Z**. So the "Z and D swap" below is dropped: the sink stayed
where it was and became held. Ko Ko's "the mage's r skill is very lame" is about the R key: Ley Fan here, and the other
two mages' skill on that key. Ko Ko's answers: the idea "looks promising"; untouchable with no health cost is fine
("feel free to become more confident in your judgement"); and the Z key's skill "usually is the longer cd, and is more
powerful with more aoe damage".

Original status line: proposal. Nothing is built. His reference was another game's class; every name, look and effect here is
our own.

## The idea in one line

Ley lines are not light under the ground. They are the seams where this world is stitched to what lies under it: **the
Between**, a dark, starless place. The Ley Mage is the one mage who can put a hand through. Her circle is a place she
has worn thin; her spells are cuts, folds and pulls in space; and when the seam gives way entirely she crosses over
and fights as what she is on the other side.

Look: black and deep violet with a hard bright rim, so every spell is a dark shape with a clear edge on any ground.
Where she cuts, you see stars through the cut. Nothing gory; it is space that tears, not people.

## The kit, key by key

Same keys and unlock levels as now except where marked **(moved)** or **(new)**. Numbers come later, from the
damage bench; this is what each skill is.

| Key | Now | Becomes | What it does |
|---|---|---|---|
| Q | Ley Bolt | **Rift Bolt** | The same three-press string. The third press is an **Implosion**: it draws what is near it in a little, then bursts. |
| Z | Ley Lance | **Undertow (new, held)** | Hold to sink into the Between: nothing can touch you, you move fast and pass under walls, and a dark stain on the ground shows where you are. Let go (or after 3 seconds) and you **Breach**: the ground tears open round you. The longer you stayed under, the bigger and harder the Breach, and everything it strikes is Ley Marked. About 16 seconds to come back. |
| E | Ley Step | **Fold** | The blink, unchanged in rules. She folds the space between two places; with the 2nd Job the fold stays as a line that slows. |
| W | Ley Circle | **Thin Place** | The circle, unchanged in rules. Drawn as a dark disc with stars showing through and a bright rim. Its rim is its timer: it burns down as the circle runs out. |
| R | Cataclysm | **Event Horizon** | In place of a star that falls: a hole opens at the cursor, drags every ordinary enemy near it to its middle for a moment, then closes on them. Still spends Resonance for more, and at full Resonance she steps through it (the form, below). |
| X | Ley Fan | **Shear** | Five cuts in the air fan out, as now; each hangs open for 3 seconds where it ends (the pools become tears). |
| C | Ley Sigil | **Pinion** | Three pins set in space; the third closes the triangle and the space inside folds shut on what is in it. |
| A | Second Circle | **Second Thin Place** | Unchanged in rules; the line between the two is a seam you can see. |
| S | Ley Tether | **Stitch** | Two enemies are stitched together through space and pulled into each other. Unchanged in rules; it already fits. |
| D | Ley Walk | **Sunder (moved from Z)** | The old lance, grown: a 16 m cut that strikes once as it opens and once as it closes, and Ley Marks everything on it. |
| F | Ley Anchor | **Waypoint** | Unchanged in rules: set it, fight, blink back. |
| V | Ley Convergence | **Three Doors** | Three rifts open round the cursor and fire through it. Unchanged in rules. |
| 5th | Ley Collapse | Ley Collapse | Unchanged: it already says what it is. |

**Why Z and D swap.** He asked for the sinking skill on Z. Today sinking is Ley Walk on D: it comes at level 30,
once a minute, on a second press. On Z it comes at level 2 and is hers from the start, which is right for the skill
that defines her. The lance goes to D and gets stronger, as a level 30 skill should. Before level 30 the Ley Mark
comes from the Breach (and from Shear after a Rift Bolt, as now), so chain reactions work from level 2.

## The form: across the seam

At full Resonance, Event Horizon does not close: she walks into it, and for 12 seconds (talents add to it, as now)
she is **the Umbral**: a dark, half-seen figure with the stars showing through her, the form's model restyled to
match. The form already has its own Q, W, E and R; they become:

- **Q, Long Dark:** a lance of nothing through everything in a 26 m line.
- **W, Sinkhole:** the ground by the cursor gives way; everything within 5 m is pulled down and struck.
- **E, Slip:** a blink with two charges.
- **Z, Breach, at once (new):** she is already under, so Z needs no holding: a full Breach where she stands.
- **R, The Closing (finale):** ends the form. Everything within 8 m is drawn through and thrown back: the form's
  heaviest blow, as Annihilation is now.

## Easy to see, easy to use

- The Thin Place's rim is its clock; the Second Thin Place the same.
- Ley Marked enemies carry one clear mark over the head, with its seconds, not a tint.
- Undertow shows its charge as a ring round where the Breach will land, growing as you hold.
- Resonance is five pips by the hero, lit one at a time, and the fifth pulses when the form is ready.
- Every aimed spell shows its shape while the key is held (the game's indicators do this already; her shapes need
  redrawing for the new skills).
- Putting the circle away (W again) stays.

## "The mage's R is lame"

A star that falls after a wait is the least exciting thing in her kit, and it is the skill a new mage waits ten
levels for. Event Horizon fixes hers by doing what players like most: it gathers a field into one place and ends
it. The other two mages need the same look taken at their R (the Pyromancer's and the Frostbinder's): that is a
separate, smaller piece of work, and I would do it after this one with the same question for each: does pressing it
feel like the best moment of the fight?

## What it takes

- **Rules (Claude):** the held Undertow and its Breach; the Z and D swap, with the mark, the skill pair, the
  follow-ups, the chain reactions, the job perks and the awakenings that name those two skills moved with them; the
  pull in Event Horizon; Z in the form. Then the damage bench, so she is neither stronger nor weaker at clearing
  packs and at bosses than she is today (she is mid-table now). Saves are not touched: skills are by key.
- **Effects, animation and the form's look (Opus):** thirteen skills and the form restyled as dark, edged, starlit
  shapes; her casts as pulls, cuts and folds; the Umbral's body. This is the larger half, and it is where "too weak"
  is answered.
- **Words:** every skill's name and description, the tutorial lines, the wiki.
- **Checks:** the kit contracts, the chain and rotation tests, a test for the held skill (untouchable while under,
  the Breach growing with time, no way to stay under for ever), and the bench before and after.

## For Ko Ko to say

1. Is the Between the right idea, and are these names yours to keep or change?
2. Undertow untouchable for up to 3 seconds every 16 or so: strong, and the point of the skill. I would not also
   make it cost health; the price is that she does nothing while under. Agreed?
3. Does the Z and D swap suit you, or should the lance stay on Z and the sink stay on D with a shorter wait?
