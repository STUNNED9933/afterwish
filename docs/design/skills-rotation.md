# Skills, MapleStory-style: one rotation, ending in the ultimate

Branch `skills-rework` (off `gear-rework`). Shadowdancer first; the other eleven follow once Ko Ko has tried it.

## Ko Ko's words (14 December 2026, 14:02)

- "0.5 seconds is way too short. Skill should have cooldowns like MapleStory. For example, while balancing shadowdancer
  you can refer to Khali from MapleStory. In fact please remake the skills if they work with the longer cooldowns."
- "I want the passive to be leveled rather than spawning in with it, same for every passive. Can we make a skill page
  UI for every class, just like maplestory?"
- "I highly recommend remaking the skills so they are balanced around having 1 good rotation ending with a ultimate
  attack with like 120 seconds cooldown. The next rotation would then end once another 120 seconds have passed and it's
  time for the next rotation. The basic skills will be used as rotation as filler before the ultimate finisher."
- Answers: bosses get a 30-minute time limit, shown clearly, with fight lengths and class damage taken from MapleStory
  bossing; talents fold into the skill page as passives; the Shadowdancer first.
- The live fixes (Wishkeep click, loading screen) wait until everything is done.

(The 0.5 he read was a share, not seconds: round 4 had every skill back in half its written time, a 9 s skill in 4.5 s.
Either way it goes: written cooldowns become the real ones.)

## What MapleStory does (Khali, the reference)

- **Filler with no cooldown.** Arts: Flurry, 7 hits on up to 7 enemies, pressed or held all fight. Every hit takes
  time off her dashes.
- **A dash on a short cooldown.** Void Rush: 5 s, shortened by Arts hits; Void Blitz 6 s (with 2 s of Dark Sight).
- **Short skills woven between fillers.** Hex: Chakram Sweep 6 s, Fury 12 s, Split 14 s.
- **A minute skill.** Death Blossom: 60 s.
- **An escape.** Desert Veil: 3 s of invincibility, 75 to 85 s.
- **The 2-minute burst.** Oblivion (120 s: Void and Hex skills 30% harder for 30 s, and her dashes reset),
  Resonate: Ultimatum (120 s, 20 to 30 s of awakened chakri), Conversion Overdrive (120 s). The rest of the bossing
  classes were brought onto the same 2-minute cycle, so a party bursts together.
- **A 6-minute finisher.** Hex: Sandstorm, 360 s (6th job): held, then released.
- A party's burst is about 20 to 30 s of each 120; bossing guides put about half a class's damage in it.

## The rules for every rebuilt kit

1. **Filler:** one skill with no cooldown, the key held down. Its hits shorten the dash.
2. **Dash:** 4 to 6 s.
3. **Short skills:** 5 to 15 s, cast as they come back, between fillers.
4. **Middle skills:** 30 s and 60 s: what is set up (a shadow, a puppet) and spent.
5. **An escape:** a few seconds untouchable, 60 to 90 s.
6. **The burst, every 120 s:** a burst buff and the ultimate, both 120 s. The rotation ends on the ultimate, and the
   next ends when 120 s more have passed. The burst (about 25 s) carries 40 to 50% of a cycle's damage.
7. **No hidden multiplier:** the cooldown written on the skill is the one it has (round 4's CD_BASE goes from a rebuilt
   kit at once, and from the game when all twelve are done). The cooldown-reset chance never touches a 60 or 120 s skill.
8. Nothing plays itself and nothing takes a share of a boss's health (Ko Ko's standing rules).

## The Shadowdancer, Khali-style

Keys as shipped (src/ui/skillkeys.js; the slot names in the code differ: Q q, W z, E e, R x, A w, S c, D b1, F b2,
Z b3, X en1, C en2, T r).

| Role | Key: skill | Cooldown | Khali's |
| --- | --- | --- | --- |
| Filler | Q: Starglass Kunai (held); each kunai that lands takes 0.5 s off Nightstep | none | Arts: Flurry |
| Dash | E: Nightstep | 5 s | Void Rush |
| Short | W: Twin Fangs; F: Moon Arc; S: Twin Fangs (the cone); R: Whirl of Blades; D: Hanging Blades | 6, 10, 8, 12, 14 s | Hex: Sweep, Fury, Split |
| Middle | A: Cast Shadow (the shadow now stands 25 s) | 30 s | Summon Chakri |
| Minute | X: Shadow Puppet | 60 s | Death Blossom |
| Escape | Z: Eclipse: trade places with your shadow, cut the line between, and 3 s untouchable | 60 s | Desert Veil, Void Blitz |
| Burst buff | C: Eclipse Gate: also 30 s of +30% with every shadow skill, and Nightstep back at once | 120 s | Oblivion |
| Ultimate | T: Night's Verdict, the finisher | 120 s | Ultimatum, Sandstorm |

The rotation: open with C, A, X, then the short skills, and T to finish the burst; then Q held, with the short skills as
they come back and A every 30 s, until C and T are back at 120 s.

## The skill page (every class)

- One window (K), a tab for each advancement: **Class** (1 to 29: Q W E R and Z X C), **Subclass** (30: the
  signatures B1 to B3, the passives, and what were talents), **Enlightened** (X and C), **Job** (100). Esc closes it.
- Each skill: its icon, name, level / most, and a + to spend a point; the tooltip shows this level and the next.
- Actives are learned at level 1 when they unlock, as now. **Passives start at 0** and are levelled with points,
  every one of them; nothing passive comes for free.
- Points: the Class tab spends skill points (as now); the Subclass and Enlightened tabs spend subclass points (what
  were talent points, more of them, enough to fill both by level 100). MapleStory keeps each advancement's points to
  its own tab the same way.
- A save from before: talents stay as levels of the passives they became; the old free passives start at 0 and their
  points are given back to spend.

## Order

1. The skill-level system, for every class (points, levels, passives at 0, save conversion).
2. The Shadowdancer rebuilt to the table above, with a rotation bench: 240 s against a boss, an average player
   pressing what is ready, the burst every 120 s; damage in and out of the burst.
3. The skill page.
4. Tests, the bench, boss fights, screenshots; then Ko Ko tries it.
5. The other eleven, then the bosses' 30-minute limit and fight lengths from MapleStory's numbers.
