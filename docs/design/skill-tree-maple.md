# The skill page, MapleStory's way: a tab for each job, skills learnt with points (proposal)

Ko Ko, 14 December 2026, 15:38 to 15:39 (after trying the first skill page):
- "please look at the skill page of maplestory and follow that, not every point should go to active skills only, not
  every skill slot has to be unlocked"
- "only at lv 100 should all skills be unlocked, with 200 being the 5th job skills, with map wide effect and high burst"
- "I feel the kunais should have different levels, to capture that maple feel. After each job advancement the starglass
  kunai should be upgraded to something like starglass Kunai II, with improved effects."

## MapleStory's (Khali, the reference)

- A tab for each job: Beginner, 1st (level 10), 2nd (30), 3rd (60), 4th (100), then Hyper skills (140) and 5th job (200).
- Each tab holds actives, passives and buffs. Every skill starts at level 0 and is learnt with skill points; points come
  with every level (3 a level), and a tab's points are spent in that tab. By about level 140 every skill of jobs 1 to 4
  can be maxed; before that, the order you learn them is the choice.
- The main attack is upgraded at each job: Khali's Arts: Cross Cut (1st), Dual Edge (2nd), Triple Bash (3rd), Flurry
  (4th), each taking the last one's key and doing more.
- Passives are a good share of the points: masteries, stat boosts, and the class's own rules.
- 5th job (200): a few big skills, many on the 2-minute burst.

## Afterwish's, proposed

Tabs: **Beginner** (1 to 9), **1st Job** (10), **2nd Job** (30, the subclass), **3rd Job** (60), **4th Job** (100),
**5th Job** (200). Hyper Stats stay where they are (Stats and more).

- Skills start at 0 (the Beginner tab's at 1, so the tutorial has its keys). A + learns or levels one.
- Three skill points a level from 10, spent in the tab of the job you are in (older tabs can still take them). Each tab
  can be filled by a little past the next job; everything by about 120. Nothing is unlocked past level 100 but the 5th Job.
- The main attack goes up a step with each job, on the same key: **Starglass Kunai I** (2nd), **II** (3rd), **III**
  (4th), each new one taking the last one's levels as its start and adding an effect.
- About a third of each tab is passives: the subclass's rules (Twin Shadows, Ring of Blades, Moonlit Edge), the talents
  as they are now, and a mastery for each job (a share of crit, attack and the like, small numbers, as MapleStory's).
- The 2-minute rotation stays: burst buff and finisher at 120 s.
- **5th Job (200):** one skill each subclass, map-wide and a very large hit, on the 2-minute burst (or longer).

### The Shadowdancer, tab by tab (keys as shipped)

| Tab | Actives | Passives |
| --- | --- | --- |
| Beginner (1) | Q Mercy Stroke (the Rogue's strike), E Nightstep | none |
| 1st Job, Rogue (10) | W Flying Dagger, R Whirl of Blades, A Fan of Knives, S Twin Fangs, T Last Rites | Nimble Body (speed, dodge), Dagger Mastery |
| 2nd Job, Shadowdancer (30) | Q Starglass Kunai I (replaces Mercy Stroke), A Cast Shadow (replaces Fan of Knives), D Hanging Blades, F Moon Arc | Afterimage (the trait), Twin Shadows, the tree's first row |
| 3rd Job (60) | Q Starglass Kunai II, Z Eclipse, X Shadow Puppet | Ring of Blades, Shadow Mastery, the tree's second row |
| 4th Job (100) | Q Starglass Kunai III, T Night's Verdict (replaces Last Rites), C Eclipse Gate (the burst) | Moonlit Edge, the capstone, the Job Advancement's perks, combo and chain |
| 5th Job (200) | one map-wide burst skill | none |

The Enlightenments stay as what opens X and C (with the 3rd and 4th Jobs' levels).

## Decided (Ko Ko, 14 December 2026)

1. Heroes from before: every skill point given back once, free, to spend again. The subclass is kept; the page says so
   once (`p.treeRefund`, put away with Got it).
2. Skill levels: MapleStory's, 10 to 30, three points a level from 10 to 149 (420 in all).
3. The 5th Job skill: 360 s, its own moment, map-wide and high burst.

## Status (14 December 2026, skills-rework)

- Done: the tree for every class and subclass (`src/sim/skilltree.js`), the page by job (`src/ui/skillpage.js`),
  the one free reset, Starglass Kunai I, II and III (pierce, then pierce and Marks), auto-assign, Shift-click for as
  many levels as it takes, respec keeping the 1st Job tab. Checks: `test/skilltree.test.mjs`, `test/skillpage.py`.
- The checks written before the tree run on the old way (`test/helpers/legacy-skills.mjs`); the game, the server, the
  contract journey and the benches are on the tree.
- The 5th Job (`src/sim/fifth.js`): one skill each subclass, given with the job at 200, on 3 (0 over the shoulder),
  beside the T on the bar, hidden (and unnamed in the menus) until it is the hero's. Every enemy on the map takes it in
  a few waves (some Mark, burn, freeze or stun); 360 s, untouched by cooldown cuts. Set on the bench to about 8% of a
  six-minute fight's damage for every subclass (`FIFTH_SHARE`; bench `PCT1=1 MID=1 LEVEL=200 RARITY=6 PLUS=10 ENL=2
  SECS=360 AVG=1`, `NOFIFTH=1` without it). Its icons borrow other skills' paintings for now.
- Balance (14 December): the tree keeps the game where it was balanced. Auto-assign spends each job's points in its
  own tab first (the levels it was the newest job: 10 to 29, 30 to 59, 60 to 99, 100 to 149), as a hero who pressed it
  every level. A hero's damage is then scaled by level (`TREE_COMP`, one curve before the subclass and one after) so that
  such a hero deals what one of that level dealt before the tree: about 1.4 to 1.85 times at levels 5 to 15 and right
  after the 2nd Job (skills at their first levels), 0.76 from level 149 (every passive maxed adds about a third). Each
  point still counts. Measured on the bench (LEGACY=1 against the tree), checked by `test/treebalance.test.mjs`. The
  subclass's own ultimate comes with the 2nd Job (a form is what a subclass is), and Starglass
  Kunai I to III run from 80% to 108% of the calibrated Q (their pierce and Marks are what each adds most).
- Spread left (level 75, the bench): Bulwark +19%, Ley Mage +17%, Corsair -26%, Shadowdancer and Samurai -14%; for the
  subclass rebuilds on the 2-minute rotation to settle.
- Next: the rebalance (the new stat passives add about 30% at level 200, and levels 1 to 9 have no
  points now); the other eleven subclasses' own upgrades for their main attack.
