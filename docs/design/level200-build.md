# Level 200: the build (branch `level200`)

Ko Ko, 13 December 2026: "please fully implement the level 200 system ... Any discrepancies can refer to maplestory".
The plan and every decision are in the redesign doc ("Levels 101 to 200", "Hyper Stats in place of Wishborne", "The
level-200 build, in stages"). This file is the working checklist for stage 1, kept in the repo so the work can be
picked up again from here. Nothing on this branch goes to `main` until the stage is done and its tests pass; no save
is converted until Ko Ko has read the dry-run report.

## Stage 1: the core

### 1a. Levels 101 to 200 (replace Wishborne and Beyond)
- [x] `CONFIG.MAX_LEVEL` 200. Every `>= CONFIG.MAX_LEVEL` that meant "at 100" is looked at: most become `>= 100`
      (`CONFIG.OLD_CAP` / a named constant `ENDGAME_LEVEL = 100`), a few really mean the cap.
- [x] EXP above 100 (`expToNext`): priced from `capExp()` rising each level (like `beyondNeed`), sized for about 25
      hours from 100 to 200 for now; lengthened later as content arrives (Ko Ko leans to about 50 hours).
- [x] Base stats keep growing per level past 100 as they do below it (`recalcStats`: `L` already drives them; check
      the class curves and gear `ilvl` caps).
- [x] Wishborne removed: `gainExp`'s branch, `wishNeed`, `WISH_STATS`, `wishSpend`, `wishReset`, the Wishborne UI,
      `WISH_CAP`/`wishCap` (Job Advancement at level 100 instead of 1,000 Wishborne levels: `jobs.js`, the trial
      quest's check at world.js ~7451), `wishBank`, events `wishUp`/`wishBanked`/`wishCapped`/`wishCut`.
- [x] Beyond removed: `beyondHere`, `beyondExp`, `beyond`, Beyond ranks/points (`RANK_DAMAGE_BEYOND`, `beyondPts`,
      `beyondShards`), Lacuna's own level; Lacuna counts the real level.
- [x] Enemy and gear levels above 100 allowed (map levels, `rollItem` level, `relevelItem`, Eternal `ilvl`).

### 1b. Hyper Stats (MapleStory's)
- [x] `sim/hyper.js`: the ten stats, the cost ladder (1, 2, 4, 8, 10, 15, 20, 25, 30, 35, 50, 65, 80, 95, 110),
      points per level from 101 (10, 12, 14, 16, 18 for each band of 20), spend and reset (gold, rising).
- [x] Applied in `recalcStats`; commands `hyperSpend`, `hyperReset` (FRIEND_CMDS); saved.
- [x] UI: a Hyper Stats panel (the old Wishborne panel's place), icons from the 1.105 run (`hs_*`).

### 1c. Rebirth removed
- [x] `rebirth.js` perks, Starmarks, `expMult`'s rebirth parts, New Game+, Ember (`emberScale` and the Depths' Ember
      gates: opened by level and the Primordial before), the Rebirth UI and the Starborn record.
- [ ] Story: Wren's next chapter and the way into the Deep ask for level 100 and The Unmade beaten (wording to Ko Ko).
- [ ] Places tuned against Starborn heroes (the Deep, Caelum, Lacuna) re-tuned for levels (stage 2 finishes this).

### 1d. Gear toned down
- [x] Crit lines at 45% (no soft cap, no overflow to crit damage, Eternal crit limit 60), crit damage sources fewer,
      ability haste lower (skills should not reach 1 s cooldowns easily), other multipliers trimmed.
- [x] Owned gear rescaled at the same roll quality (in the conversion).

### 1e. The conversion
- [x] `convert200.js` wired: levels from Beyond / Wishborne / 20, Hyper Stat points from levels, rebirth gone, the
      Starborn Legacy paid, gear rescaled. A `v200` mark on the save so it runs once.
- [ ] The dry run (`tools/convert/dryrun.mjs`) updated; its report to Ko Ko before release.

### As built, 13 December (where it differs from the plan above)
- Crit lines are 30% of before, not 45%: 45% still gave Level-100 Immortal gear 78 to 86% crit. Upgrades (+levels,
  stars, an Eternal's growth) no longer raise Crit Chance or Ability Haste (MapleStory's Star Force adds attack, not
  crit); what they gave goes to Attack and Spell Power, which upgrades raise by the square. Attack and Spell Power
  lines are 1.5x (base 9). Ability Haste lines are 62.5% of before; Eternal limits crit 60, haste 250.
- On the bench (Immortal +10, an average player) crit is 50 to 80% (it was about 265%) and haste about 270 (it was
  1,150); a median subclass hits 0.63x of before. On the road, heroes hit 0.75 to 0.9x of before.
- Lacuna's health 260 (was 440); field bosses hit 1.2x (was 1.35), elders 1.15x (was 1.3). The boss Combat Power table
  is measured again (it had not been since 1.74.2; Caelum's first boss asks 8.6M, it said 17M).
- The conversion runs as a save loads, in place, once (`v200`); it never lowers a level; Kindling and the Depths
  opened are kept in the record; Ember follows level (15 at 100) plus what the Deep gives.
- Open: the warrior and mage fall further than the archer and rogue in Eternal gear (they leaned on haste and crit);
  a class pass raises them. Live today the spread is far wider (Eternal 30: rogue and archer about 2e13 a second,
  warrior 3e10, mage 9e9).

### Tests to keep green
sim.test (balance farms past 100 re-pointed at levels), mana, mend, jobs/jobtrials, rebirth tests (removed with it),
convert dry-run test, and new: hyper.test, level200.test.

## Decided 13 December, evening (Ko Ko)
- Eternals: passives reworked, each unique and a damage bonus players care about (not tankiness); levels cost Eternal
  Fragments and gold (no more feeding Immortals); weekly bosses drop the fragments.
- Immortals only from daily bosses (Remnants, the Ring and caches stop); crafting from Immortal Fragments stays as
  bad-luck protection. First batch: 4 daily bosses (levels 100, 125, 150, 175; Normal and Hard), 2 weekly.
- The Nightmare Board starts again, with bots spread evenly from early to late game, and pages (done).
- MapleStory's stats: STR, DEX, INT, LUK; 5 AP a level, placed by hand or Auto-assign, a reset item for gold.
  MapleStory's damage formula as closely as can be.
- Each subclass becomes its own character (as MapleStory's jobs), with its own region for its main story; the
  stories all lead into the Deep and Caelum.
- Order: stats and the formula first, balance fitted again once, then the twelve characters, then the bosses.

### Main and secondary stats (MapleStory's, by the job each subclass is closest to)
| Subclass | Main | Secondary | Like |
| --- | --- | --- | --- |
| Berserker | STR | DEX | Hero |
| Bulwark | STR | DEX | Paladin |
| Samurai | STR | DEX | Hayato |
| Sharpshooter | DEX | STR | Marksman |
| Windrunner | DEX | STR | Wind Archer |
| Grovekeeper | DEX | STR | Pathfinder |
| Assassin | LUK | DEX | Night Lord |
| Shadowdancer | LUK | DEX | Shadower |
| Corsair | DEX | STR | Corsair |
| Pyromancer | INT | LUK | Fire/Poison |
| Frostbinder | INT | LUK | Ice/Lightning |
| Ley Mage | INT | LUK | Bishop |

## Stage 1.5: stats (before the bosses; everything is re-fitted once after it)
- AP: every stat starts at 4; 5 AP each level; Auto-assign puts 4 in the main stat and 1 in the secondary.
- Damage: (4 x main + secondary) x Attack (Magic Attack for a mage) x weapon multiplier / 100, then x (1 + Damage% +
  Boss%), x (1 - enemy Defence x (1 - Ignore Defence)), x crit (base +35%, plus Crit Damage), x final damage.
- Gear: Attack / Magic Attack lines (today's Attack Damage / Spell Power), and STR / DEX / INT / LUK lines.
- Then: the subclass characters and their regions (a stage of its own), the bosses, Eternal fragments.

## Stage 2, first pass (built 13 to 14 December, overnight)
The places that exist, at the levels a hero comes to them (`src/sim/levels200.js`):

| Area | Maps | Levels | Boss levels |
| --- | --- | --- | --- |
| The Deep | Depths VI to X | 100, 110, 120, 130, 140 (each 8 deep) | the Primordials 104 to 144 |
| Caelum | Sky Road, Court of Answers, Hall of Wants, Zenith | 145, 152, 159, 166 | the Granted 149 to 170 |
| Lacuna | Act I 170 to 180, Act II 182 to 188, Act III 190 to 194, Act IV 196 to 200 | | 175 to 201 |
| The Boss Hall | daily 100, 125, 150, 175; weekly 160, 190 | | |

- Enemies there are their own level now (not tier V's 100 with multipliers); tier V keeps its pace, elites and Doom.
- Quests follow their maps (two levels below); a hunt anywhere follows its quarry's first map.
- Ember follows level: 15 at 100 and 3.5 a level, so each Depth's need is met as its level is reached. Animus too:
  a quarter at 145, all of it at 166. The gates ask level 145 (Caelum) and 170 (Lacuna).
- Pay: kills a level rise from about 650 at 100 to about 2,000 at 200 (`climbExp`); measured with the farming bot,
  a level takes about 20 minutes at 100, 30 at 140, 20 in Caelum, 35 to 50 in Lacuna: about 55 hours from 100 to 200
  before quests and bosses (Ko Ko asked for about 50).
- Each boss on the climb asks about 0.6 of the Combat Power expected at its level (`heroCp`: Ancient at 100,
  Immortals gathering through the 140s, Immortal +10 by 190) and hits with its level's damage times 0.45 (`BOSS_DMG`).
  Fights measured: 64 to 205 seconds for a warrior in that gear, no knock-outs (the Weight needs her adds killed).
- Lacuna no longer rises with the hero (`lacunaFoeScale`): its level does that.
- Story bots from past the Unwish (geared as `heroCp` expects, no upgrades, no Boss Hall): Depths VI to VIII, 100 to 120,
  about 25 minutes a level, no knock-outs; Caelum 145 to 160 about 48 minutes a level before its pay went up to 2
  (about 30 expected now); Lacuna 170 to 175 and Vesper beaten by a Berserker in Immortal +8. An Archer training on the
  Sky Road still falls to the Ianitor now and then (the Granted live on the maps people train on).
- The guide: into a Depth by the Waygate's Descend, into Lacuna by the crack, trains on the climb's maps past 100, never
  in a boss's room. Against a Lacuna boss before Vesper it counts the hero's strength as Lacuna scales its people.
- The conversion: old gear gets its class's stat lines (`statGear`) and pieces of item level 90 and up rise to the
  hero's new level (`levelGear`). Veterans keep 3.3M Combat Power at 200 (see level200-dryrun.md).

Also built that night: the knocked-out screen (grey, a minute, raised by a friend standing over you for three
seconds, Return to town at once, tips to get stronger); the Votum map shows the Deep, Caelum and Lacuna; five Boss
Hall bosses in their own models (Vaelmor's model failed Tripo's rigging check: a stand-in for now).

Not yet: new regions between 100 and 200 (the plan's stage 2 proper), the subclass characters (see
subclass-characters.md), boss difficulties for story bosses, Fifth Job, the marketplace.
