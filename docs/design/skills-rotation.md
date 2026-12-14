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

## Status (14 December, evening)

- Done on `skills-rework`, every test passing (72 commands, `npm run check`, test/skillpage.py):
  - passives from 0, five levels each, on subclass points (15 more points, from level 32 to 88); a level gives a fifth
    of the strength (sim/chains.js PR_STRENGTH, RULE_STRENGTH say which numbers are strength);
  - the Shadowdancer on the rotation (sim/rotation.js); levels raise damage, never a 30 s or longer skill's pace; the
    reset chance never skips a 60 s or longer skill;
  - the skill page (ui/skillpage.js), in the T / L window's Skills view.
- Bench, SECS=240 ENL=2 AVG=1: 29.4M at level 200 (the old kit: 29.8M over 60 s; over 240 s it ran out of mana and fell to
  21.7M), 51% in the bursts; 522k at level 100 (old 547k). Vesper, real Defence, 4 minutes, a Berserker-geared rogue:
  2 kills, no downs, 1,055M dealt (the old kit: 2 kills, 1,006M).
- Seen while doing it, for the other eleven: over a 240 s fight most kits run out of mana (the Berserker, the old
  Shadowdancer), so mana is part of each rebuild.
- Every skill its own level (Ko Ko, 15:03: "yes please. Each level can give a certain number of skill points just like
  maple"): a skill point a level from 2 to 29 (28: the Class tab's seven skills to level 5); from 31 a subclass point a
  level, 57 by level 87 (the signatures and X and C, 20; the passives, 15; the tree, 22). A save from before: each skill
  that grew with another starts at that one's level, and the hero holds at least what its levels give.
  The Vesper check now fights her with each of the warrior's three subclasses (two must win clean): the Berserker went
  down on one seed in three, to be looked at in its rebuild.
- The 30-minute boss limit and MapleStory's fight lengths come after all twelve.
- test/fresh-page.py fails on `gear-rework` as well (not from this work).

## The other eleven (14 December, evening: Ko Ko, "keep going")

All twelve are on the cycle (sim/rotation.js `SPEC_CYCLES`, checked by test/rotation.test.mjs). Each kit keeps what it
is built on; what changes is its pace:

- **Kept** (its own pace): the kit's main loop. Q for all; and the Berserker's and Samurai's W (Whirlwind, the iai
  moon), the Sharpshooter's Deadeye and the Ley Mage's Cataclysm (their T).
- **The rest** to their place in the cycle: E 5 s, W(z) 6, S(c) 8, F(b2) 10, R(x) 12, D(b1) 14, A(w) 30, Z(b3) 60, X 60;
  each hits harder by as much as it comes back more seldom (new pace / old).
- **C** is the burst for everyone: 30 s of +30% with everything, every 2 minutes.
- **T** where it is an ultimate: a form (Pyromancer, Frostbinder, Samurai, Grovekeeper, Corsair) opens the burst and
  lasts 30 s; a finisher (Assassin's Requiem, Bulwark's Hold the Line) ends it. The Berserker's Crimson Oath (a toggle)
  and the Windrunner's Gale (it fills itself) stay as they were.
- **Scale:** everything each kit deals, set on the bench so it deals what it dealt before (level 200, Immortal +10,
  four minutes, an average player): Berserker 0.59, Bulwark 1.02, Sharpshooter 0.76, Windrunner 0.58, Assassin 1.06,
  Pyromancer 0.76, Frostbinder 1.07, Samurai 0.99, Grovekeeper 0.84, Ley Mage 1.04, Corsair 0.59 (the Shadowdancer's
  own numbers as before). Every subclass within 3% of its damage before. Then (stage 4) the spread brought into a band
  of 0.9 to 1.17 of the middle subclass (it ranged 0.66 to 1.48 over four minutes): Bulwark 1.39, Assassin 1.34,
  Samurai 1.20, Sharpshooter 0.83, Windrunner 0.52, Corsair 0.46, the Shadowdancer's SD 1.275. Level 200, four
  minutes: 22.8M (Bulwark) to 29.5M (Shadowdancer), the middle 25.2M.
- **In the bursts** (share of four minutes' damage): Berserker 34%, Bulwark 36%, Pyromancer 34%, Frostbinder 41%,
  Sharpshooter 44%, Windrunner 47%, Assassin 45%, Shadowdancer 52%, Samurai 21%, Grovekeeper 30%, Ley Mage 44%,
  Corsair 64%. The aim is 40 to 50%; the Samurai, Grovekeeper and Corsair are for a second pass with players' data.
- **Mana:** paced by cooldowns now, most kits end four minutes with most of their mana; the Berserker still runs dry.
- Tests that read numbers changed with it (each says why): give-backs on a cycle skill are whole seconds; the
  Windrunner's roll is every 5 s; the first class skill may take a moment to cast; the mana check no longer expects most
  kits to run dry.

## The gaps closed, level by level (14 December, 19:40)

Ko Ko: "there is still major gaps between top and bottom subclasses". Over four minutes against a boss (an average
player, the expected hero's gear, the Enlightenments a hero has by then) the twelve ranged 0.33 to 1.54 of the middle
one at level 40, 0.21 to 1.26 at 75, 0.71 to 1.31 at 100. Each subclass now has a share at 40, 75, 100, 150 and 200
(rotation.js CYCLE_FIT, straight lines between) that brings it to the middle one: after it, every subclass is within
0.99 to 1.01 of the middle at every one of those levels, the Corsair within 0.99 to 1.03.

The Corsair needs the most (about 3 to 4 times at 40 and 75): its Powder Keg (X) only comes into its own with the C
that sets it off, at 100. Its kit is the first to look at again once there is word from players on how it plays.
