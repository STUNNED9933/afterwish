# Level 200: the build (branch `level200`)

Ko Ko, 13 December 2026: "please fully implement the level 200 system ... Any discrepancies can refer to maplestory".
The plan and every decision are in the redesign doc ("Levels 101 to 200", "Hyper Stats in place of Wishborne", "The
level-200 build, in stages"). This file is the working checklist for stage 1, kept in the repo so the work can be
picked up again from here. Nothing on this branch goes to `main` until the stage is done and its tests pass; no save
is converted until Ko Ko has read the dry-run report.

## Stage 1: the core

### 1a. Levels 101 to 200 (replace Wishborne and Beyond)
- [ ] `CONFIG.MAX_LEVEL` 200. Every `>= CONFIG.MAX_LEVEL` that meant "at 100" is looked at: most become `>= 100`
      (`CONFIG.OLD_CAP` / a named constant `ENDGAME_LEVEL = 100`), a few really mean the cap.
- [ ] EXP above 100 (`expToNext`): priced from `capExp()` rising each level (like `beyondNeed`), sized for about 25
      hours from 100 to 200 for now; lengthened later as content arrives (Ko Ko leans to about 50 hours).
- [ ] Base stats keep growing per level past 100 as they do below it (`recalcStats`: `L` already drives them; check
      the class curves and gear `ilvl` caps).
- [ ] Wishborne removed: `gainExp`'s branch, `wishNeed`, `WISH_STATS`, `wishSpend`, `wishReset`, the Wishborne UI,
      `WISH_CAP`/`wishCap` (Job Advancement at level 100 instead of 1,000 Wishborne levels: `jobs.js`, the trial
      quest's check at world.js ~7451), `wishBank`, events `wishUp`/`wishBanked`/`wishCapped`/`wishCut`.
- [ ] Beyond removed: `beyondHere`, `beyondExp`, `beyond`, Beyond ranks/points (`RANK_DAMAGE_BEYOND`, `beyondPts`,
      `beyondShards`), Lacuna's own level; Lacuna counts the real level.
- [ ] Enemy and gear levels above 100 allowed (map levels, `rollItem` level, `relevelItem`, Eternal `ilvl`).

### 1b. Hyper Stats (MapleStory's)
- [ ] `sim/hyper.js`: the ten stats, the cost ladder (1, 2, 4, 8, 10, 15, 20, 25, 30, 35, 50, 65, 80, 95, 110),
      points per level from 101 (10, 12, 14, 16, 18 for each band of 20), spend and reset (gold, rising).
- [ ] Applied in `recalcStats`; commands `hyperSpend`, `hyperReset` (FRIEND_CMDS); saved.
- [ ] UI: a Hyper Stats panel (the old Wishborne panel's place), icons from the 1.105 run (`hs_*`).

### 1c. Rebirth removed
- [ ] `rebirth.js` perks, Starmarks, `expMult`'s rebirth parts, New Game+, Ember (`emberScale` and the Depths' Ember
      gates: opened by level and the Primordial before), the Rebirth UI and the Starborn record.
- [ ] Story: Wren's next chapter and the way into the Deep ask for level 100 and The Unmade beaten (wording to Ko Ko).
- [ ] Places tuned against Starborn heroes (the Deep, Caelum, Lacuna) re-tuned for levels (stage 2 finishes this).

### 1d. Gear toned down
- [ ] Crit lines at 45% (no soft cap, no overflow to crit damage, Eternal crit limit 60), crit damage sources fewer,
      ability haste lower (skills should not reach 1 s cooldowns easily), other multipliers trimmed.
- [ ] Owned gear rescaled at the same roll quality (in the conversion).

### 1e. The conversion
- [ ] `convert200.js` wired: levels from Beyond / Wishborne / 20, Hyper Stat points from levels, rebirth gone, the
      Starborn Legacy paid, gear rescaled. A `v200` mark on the save so it runs once.
- [ ] The dry run (`tools/convert/dryrun.mjs`) updated; its report to Ko Ko before release.

### Tests to keep green
sim.test (balance farms past 100 re-pointed at levels), mana, mend, jobs/jobtrials, rebirth tests (removed with it),
convert dry-run test, and new: hyper.test, level200.test.
