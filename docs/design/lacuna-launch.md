# Lacuna's launch: what makes it fun, and what we change for it

Written for the release that opens Lacuna to the live game through the crack in Haven (1.5.0). The research is
summarised in our own words; the sources are listed at the end.

## 1. Moment to moment: game feel ("juice")

What the literature and working designers agree on:

- **Anticipation before impact.** An attack reads well when it winds up visibly first, so the player can see it
  coming. This is what makes dodging fair, and a perfect dodge something you earned rather than guessed.
- **Impact is several things at once.** Hit stop (both bodies freeze for a few hundredths of a second), a short
  camera kick that settles quickly, a field-of-view pulse, a flash on the target, sparks at the actual point of
  contact, and a sound with a sharp start, a heavier body and a short tail. Each alone is small; together they are
  the difference between swinging at air and hitting something.
- **Restraint.** Shake and slow motion lose their meaning if they are always on. The big ones are kept for the big
  moments (a perfect dodge, a full charge, a Phasewalk, a kill).
- **The world reacts even when you are idle.** A still screen feels dead.

What Lacuna already has (1.3–1.4): hit stop, shake, FOV kick, slashes and sparks, combo counter, perfect-dodge slow
motion, layered hit sounds. **What we add:** a hit flash on the struck beast; a clearer wind-up on every beast attack
(a ring that closes in to the moment of the blow, and the perfect-dodge window lit while it is open); a kill burst.

## 2. The ultimate gauge (Phasewalk)

Wuthering Waves, the reference the player named, fills its energy bars from everything you do in a fight (basic
attacks, skills), and most of all from a perfect dodge. Its strongest move (Resonance Liberation) waits on a full
bar, and the bar sits right on the HUD so you can watch it fill. Each character spends energy differently, which is
part of what makes them feel distinct.

**For Lacuna:** Phasewalk is already filled this way (1.4.2). The button becomes large, set apart from the skills,
with its border filling round it as the gauge rises and a pulse when it is full, so you can see how close the next
one is without reading a number.

## 3. Teaching it: onboarding

- **Interaction, not walls of text.** People learn a mechanic by doing it once in a situation that asks for it, and
  forget what they only read.
- **One thing at a time.** Each mechanic is introduced on its own, in order, and only when it is needed.
- **Show why it matters.** A mechanic is taught together with the payoff (a perfect dodge shown slowing the world,
  not described).
- **Reminders later.** Loading screens and a page you can open any time carry refreshers, so nobody is stuck if
  they skipped or forgot.

**For Lacuna:** a lesson the first time each mechanic matters, done not read. "Dodge this", with the next beast held
until you do. Then perfect dodge, the four-blow string, heavy, counter, each skill, Phasewalk, the web, gear and
rifts. Each lesson is a single line with the key, done when you do it, skippable. A **How to play** page (H) has all
of them, and loading screens show tips.

## 4. Why keep playing: the reward loop

- **Action, reward, progression, and back to action.** If the reward feels meaningless or progress stalls, the loop
  breaks.
- **Small rewards often, big ones now and then.** A steady trickle (loot, XP, a gauge filling) between milestones (a
  level, a boss, a new memory of who you were).
- **Variable rewards excite more than fixed ones,** but the link between effort and reward has to stay visible.
- **Several tracks at once** suit different players: levels, the technique web, gear, story, and in Lacuna, the
  **Dimension Link**.

**For Lacuna:** the Link becomes a progression track of its own. The hero who beat the Granted falls through the
crack and wakes as a boy with no memory. He is strong by nature but has to relearn power in a world that works
differently. **Memories** return as he progresses (story milestones, bosses, rifts), and each returns more of his
first-world strength, until at the end of Lacuna he stands at his peak again. It runs both ways: what he becomes in
Lacuna strengthens every hero on the account in the first world.

## 5. Seamless

A frozen picture while the game loads reads as broken. Both worlds get a loading screen with real progress (assets,
the land, the music), tips while it fills, and work spread over frames instead of one long freeze.

## Sources

- Pichlmair and Johansen, *Designing Game Feel: A Survey* (ITU Copenhagen), arxiv.org/abs/2011.09201
- Mark Brown, *Secrets of Game Feel and Juice* (Game Maker's Toolkit)
- Wikipedia, *Game feel*
- Hackread, *The "Juice" Factor: Designing Game Feel*
- Game Developer, *6 mistakes that'll drain the juice out of your game*
- Lin et al., *Impact feel* feature framework (University of Washington)
- Game8 and Dexerto on Wuthering Waves' Concerto Energy and Resonance Liberation
- GDevelop, *Text-based game tutorials don't work*; Unity, *First-time user experience tips*; Wayline, *Tutorials
  as onboarding*
- Roblox Creator Docs, *Core loops*; Game Developer, *Psychology and Destiny's loot system*, *Power progression in
  games*
