# The skill book (proposal, 8 December 2026)

Status: **a proposal for Ko Ko to approve.** Nothing here is built except the keys it sits on (1.33).

## What Ko Ko asked for

- "More skills rather than just 4 skills like mobas, with more simple lower cooldown basic skills and longer cd
  stronger and flashy skills, and the constant goal to unlock more skills (players love job advancements)."
- "Lower cooldown skills on the resting buttons (q w e r), higher cd skills around the resting keys ... I plan to have
  many skills (think maplestory)."
- "Borrowed skills can become mostly passives/toggles (berserker's blood oath), with more personal unlocked skills
  (e.g. sharpshooter itself can have 16~ skills and passives to unlock)."

## The shape

Each subclass has a **book of 16**: 10 skills you press, 4 passives, 2 toggles. A new page opens every few levels, so
from level 1 to 100 there is never more than about 7 levels without something new.

| Job | Levels | What opens |
| --- | --- | --- |
| The class (Archer) | 1 to 19 | 6 skills: the four on Q W E R (1, 10, 3, 15) and two on A S (2, 30 today: moves to 8 and 18) |
| First advancement (Sharpshooter) | 20 | The subclass: its trait, its own versions of the class skills, **1 new skill and 1 passive at once** |
| Second advancement | 40 | A quest and a short trial at the instructor: 1 skill, 1 toggle, the form |
| Third advancement | 60 | A quest and a trial: the second big skill (on G), 1 passive |
| Fourth advancement | 80 | A quest and a trial: 1 skill, 1 toggle |
| Mastery | 100 | The last passive, and the subclass's title |

Between advancements a page opens at 26, 32, 46, 52, 66, 72, 86 and 92 (a skill or a passive each).

**Keys** (1.33's layout, filled): Q W E R quick; A S D F stronger; T the ultimate; G the second big skill; Z X C the
last three. Passives need no key. Toggles are switched in the book (or bound to a key if the player wants).

**Points.** Skill points stay as they are (five ranks a skill). Every skill in the book can be ranked; there are not
enough points to max the book (about 60% of it at level 100), so two Sharpshooters differ. *(Choices cost something;
no tree can be filled completely.)*

## Borrowed skills become passives and toggles

Today, beating the Quiet with a class lets every class borrow a pressed skill from its subclasses on D and F. Under
this proposal D and F hold your own skills, and what you borrow is **one passive or toggle from each other class**
(two slots, as now). Example: from the Berserker, Blood Oath as a toggle (lose health over time, deal more); from the
Bulwark, a passive (take less from the front); from the Frostbinder, a passive (your slows last longer).
*Why:* a borrowed button on D or F competes with your own book for the best keys; a borrowed passive changes how your
own skills play, which is a real choice and costs no key.

## The Sharpshooter's book, in full (the example to judge the idea by)

Her idea stays: one arrow, one problem solved; far is strong; the dragon wakes after enough Deadeyes.

| # | Level | Key | Name | Kind | What it does |
| --- | --- | --- | --- | --- | --- |
| 1 | 1 | Q | Ricochet | quick, 5 s | An arrow that glances from enemy to enemy (today's) |
| 2 | 10 | W | Snap Shot | quick, 2.5 s | A fast arrow from the hip (today's) |
| 3 | 3 | E | Evasive Roll | quick, 9 s | Roll, then shoot faster (today's) |
| 4 | 15 | R | Pinning Shot | quick, 5.5 s | A line shot that slows (1.33) |
| 5 | 8 | A | Steady Breath | strong, 8 s | Breathe: your next shots hit harder (today's) |
| 6 | 18 | S | Scatter Shot | strong, 10 s | A cone that slows (today's) |
| 7 | 20 | D | **Marked Shot** | strong, 12 s | Marks one enemy for 8 s: your shots at it from 8 m or more cannot miss their crit. Gives a Wyrmmark |
| 8 | 20 | passive | Long Watch | passive | Further is stronger (today's trait) |
| 9 | 26 | F | **Fall Back** | strong, 14 s | Leap 8 m backwards and loose three arrows where you stood |
| 10 | 32 | passive | **Counted Arrows** | passive | Every fifth arrow you loose is a free Snap Shot |
| 11 | 40 | T | Deadeye | ultimate, 40 s | The one big shot (today's) |
| 12 | 40 | toggle | **Heavy Draw** | toggle | On: you shoot 25% slower and each arrow hits 35% harder. For bosses |
| 13 | 46 | Z | **Flare** | strong, 20 s | An arrow that lights a circle for 6 s: enemies in it are slowed and take Wyrmmarks from every hit |
| 14 | 60 | G | **Dragon's Roost** | big, 60 s | Plant your feet for 8 s: you cannot walk, your range is half again as long and every arrow pierces |
| 15 | 80 | X | **Tail Wind** | strong, 18 s | 5 s in which Evasive Roll has no cooldown |
| 16 | 80/100 | toggle, passive | **Long Shadow** / **Dragon-eyed** | toggle, passive | Toggle: your basic attacks reach 3 m further but you walk 10% slower. Mastery: Dragonsight lasts 3 s longer |

Dragonsight (the form) stays what it is: woken by Wyrmmarks, now with more ways to place them. Cooldowns of
today's skills are the Archer's base ones, for scale; hers differ a little.

## Power: more buttons, not more damage

The game already holds each subclass to a measured damage per second (`classPower` in `src/sim/balance.js`). The
book is added **inside that budget**: when a hero has more skills to press, each does a smaller share. A level-100
Sharpshooter with the whole book does the damage she does today; what she gains is things to press, ways to move and
choices. *(Numbers stay small; sideways before upward.)* The benches (`test/bench-dps.mjs`) get a bot that plays the
whole book, so this is measured, not hoped.

## What it costs to build

- 12 subclasses, about 9 new skills, passives and toggles each: about **110 new entries**. Skills are made from the
  engine's existing kinds first (line, bolt, cone, nova, dash, leap, zone), so most are data, a check and an icon.
- Icons: about 110 at 5 credits = **about 550 credits**.
- Order: the Sharpshooter first, whole, played and judged; then one subclass of each other class; then the rest.
- The advancement quests at 40, 60 and 80 are new story beats and need Ko Ko's word on what happens in them.

## Questions for Ko Ko

1. Is 16 (10 pressed, 4 passive, 2 toggle) the right shape, or should more of the 16 be pressed skills?
2. Advancements at 20, 40, 60, 80 with a quest and trial each: yes?
3. Borrowed skills as one passive or toggle per other class: yes?
4. The Sharpshooter's seven new entries above: any to drop or change before I build her?
