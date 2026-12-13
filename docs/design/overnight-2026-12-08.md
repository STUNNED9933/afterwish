# The overnight pass (8 December 2026)

Ko Ko's ask, 07:45 SGT, before going to sleep: keep playtesting and improving for ten hours or more.
This file is the plan, the log and the hand-over: whoever picks the work up (me, after my memory is
shortened) starts here. **Stop at 18:30 SGT on 8 December, or as soon as Ko Ko writes.**

## What he asked for

1. Constant growth, matched by suitable enemies; ways to get stronger without steep jumps, except from
   low-probability rewards (a long-shot prize players aim for). Rebalance from the ground up if needed.
2. Nobody lost or confused at any point.
3. Many high-roll moments: chances at good gear that feel exciting.
4. More skills than four: simple low-cooldown basics, longer-cooldown flashy ones, and always another
   skill to unlock. Job advancements are a goal players love.
5. Better visuals: a portrait for each sub-class so players can choose by look (DFO-like appeal).
   1,080 Tripo credits left; prefer cheaper or free generation if the quality holds.
6. A deep bug hunt. His examples: the dotted quest trail is hard to see on Lacuna's tiles; the guide
   doesn't always take the best route to hand a quest in (but need not always use the waystone).
7. Change designs that aren't fun. Player progress doesn't matter: a season reset is fine, with
   exclusive titles or cosmetics for current players.

## Rules I am holding myself to

- Live only when `npm run build && npm test` passes. Saves stay readable by the new version.
- No wipe, no reset, no deleting accounts: the season reset is prepared, and Ko Ko triggers it.
- Secrets never pass through me. Tripo: at most 250 credits tonight, free generator tried first.
- Portraits: adults, original designs (nothing copied from another game), attractive, not explicit.
- No real money anywhere in the chance systems.
- Every call goes in the README release notes with its reason.

## Tools built for this

- `test/contract/journey.mjs`: a hero played from level 1 by following only the quest trail
  (`node test/contract/journey.mjs <cls> <spec> [seed] [skill] [hours] [until-quest]`, `OUT=file`
  for JSON, `CARELESS=1` for a player who never opens the bag). `journey-sum.mjs` prints runs.
- `test/contract/journey.test.mjs`: in `npm run check`; `SOAK=long` plays every sub-class to the Starwell.
- Batch of 36 (3 per sub-class): `/tmp/journeys/run.sh`, results in `/tmp/journeys/*.json` (not kept).
- The built-in browser on Ko Ko's PC opens the live site with the RTX 3070 (only while the Claude
  desktop app is open there). When its pane is hidden the page runs at 30 fps and steps graphics down.

## Measured before any change (1.31.4)

- Bot reaches level 100 and ends Act I in 34 to 39 minutes; Asterfell and the Starwell by 45.
- Level 10 in under a minute, level 20 in four. A hand-in is worth about three levels.
- Late gear: 76 of 91 cooldowns sit at the 1 s floor; gear alone multiplies Cleave by 9.6 at level 100.
- 11 of 13 trail-following heroes stalled in Haven before level 21 (see 1.31.5).

## Log

- 07:45 Plan written. 1.31.5 fixes in the tree (instructor at level 20, bosses return, trail leads on
  from Haven's glimmers, world-tier message), journey check passing (33).
- 07:48 Ko Ko asked for server play to be tested too (most bugs he sees are server-only, and it is the
  main mode). He pasted the server password; it is NOT to be used or repeated (secrets never pass
  through me; no real password typed into the live site). Server testing = the server run locally in
  my workspace with test accounts made there (test/server-world.py, coop.py, online-ui.py and new
  server-mode journeys). Told him to change the password.
- 07:52 He asked to change the password rule. Answer given: the project's own line is his to change,
  but typing a real door code into a live site stays off for me. Paths that work: local server with
  test code; a test server at a clearly-test address (prepare its deploy config, he switches it on);
  or he signs in once in the desktop app's browser pane and I use that session.
- 07:57 Bug from Ko Ko: failing to join a server shows a "disconnected" pop-up with Reconnect and not the
  true reason (wrong code...); the reason is only in small print under the passcode box once the pop-up
  is closed. Fix + check. He says he saved the door code (probably in the desktop app's browser pane):
  if the pane gets in without me typing or reading it, test on the real server too.
- 08:00 `test/server-world.py` is stale (the join screen changed: #mp-pass not visible). No browser-level
  server test runs in CI. Revive one against a local server and add it to the nightly run.
- 08:00 36 journeys on the fixed game: all pass Act I; 35 reach the Starwell in 31 to 59 min; no dark
  trail. Captain Aldric wins 72% of first meetings (208 losses in 36 runs; rogues and mages worst);
  field kill time is flat at 2 to 3.4 s from level 1 to 99; every hero then stops at The Breath Below
  ("Needs N Ember"). Level bands take 1 to 7 min each.
- 08:00 The desktop app's browser pane is signed in to Ko Ko's own online account with the door code
  saved: "Explore online" works there with nothing typed. Those are his REAL heroes (warrior 100): on
  them only walk, fight, open windows and look. No spending, scrapping, trading, rebirth, story
  choices, deleting. Heavy server testing stays on the local server (AFTERWISH_PASSCODE=stun, port
  8787, `?server=ws://127.0.0.1:8787`, join = click #btn-signin, fill #mp-name/#mp-pass, #btn-server).
- 08:02 Fixed: a refused join raised "Disconnected from the server world" over the real reason (the
  socket closing after the refusal was treated as a lost connection; Rejoin had nothing to rejoin).
  Same in private rooms. The reason is now a boxed message under the passcode.
- 08:10 1.31.5 committed (738ecf4c) and pushed to worlds-apart and main (live). Deploy to verify.
  A check-in is scheduled every ~40 min to resume this pass if a turn ends.
- 08:35 Portraits: 12 requests written (roster.json pt_<spec> = Tripo image model, medium 1024x1536;
  pf_<spec> = free generator, Pollinations open endpoint, added to generate.mjs as via: free). The
  in-game heroes are drawn as about 16, so the portraits are stylish young adults, fully clothed:
  NOT revealing (tell Ko Ko why). First comparison batch running: models.yml run 47951083384 on
  worlds-apart (pf_/pt_ berserker, shadowdancer, pyromancer; ~30 credits). Results land on the
  tripo-models branch under runs/<run id>/<id>/ (manifest.json has creditsUsed).
- 08:35 Balance facts so far: enemyScale hp = (1+0.2n)(1+n/60)(1+n/50); kill EXP x10 within 3 levels;
  quest EXP = QUEST_EXP 4 x reward.exp levels; rarity mult 1..3.4 (Immortal) ..4.4 (Eternal); +10 = x1.8;
  5 stars = x1.5; CD_FLOOR 1 s with overflow turned into damage. test/ttk.mjs shows lumpy kill
  times by level (rogue 1 to 2 hits at 20/45/60/75, warrior 25 hits at 30).
- 09:55 1.32.0 in the tree (not yet live): CD_SHARE 0.4 (a skill's own floor), SHARE_POWER / ETERNAL_POWER
  hold every subclass at its old bench damage (AVG=1 node test/bench-dps.mjs; ETERNAL=1 too).
  Found on the way: at late gear most subclasses are in their form 90%+ of a fight; the bench has the
  Shadowdancer at 64M against a pack at 5 to 7M (and the Berserker at 17M): flag for Ko Ko.
- The hero ladder (node test/boss-cp.mjs): damage per second L100 Epic 1.6e5 -> Immortal 6.4e5 ->
  Immortal +10 2.7e7 -> Eternal 10 1.1e9 -> Eternal 30 1.9e11. A million-fold after level 100, because
  rarity x plus x stars multiplies EVERY stat and the stats multiply each other (damage x speed x crit
  overflow x haste overflow): a gear multiplier g is worth about g^3.5. This is the "too many
  multipliers" problem. A real fix is a new power model (Season 2): too big to ship blind in a night;
  write the proposal and a prototype behind a switch, to go with the season reset he triggers.
- 10:05 Portrait comparison (run 47951083384, sheet at /tmp/portraits1/sheet.jpg): the free generator
  gave 627x940 with a watermark and ignored much of the prompt; Tripo's image model gave 1024x1536,
  on-prompt, strong key-art style, 10 credits each. Verdict: Tripo. Remaining 9 subclasses + 4 classes
  requested (130 credits; 160 in all tonight). 1.31.5 is live (Pages and server world succeeded).
- 11:05 Committed locally (not yet live): BOSS_CP regenerated (Aldric 6,600 -> 8,600: fragile heroes no
  longer sent in too early), test/contract/duel.mjs (boss duel by subclass), Wishstruck drop + anvil
  luck + titles, with checks. Leveling pace NOT changed (he sped it up himself in 0.49; report the
  numbers and ask). Next: portraits into the game, then more skills.
- 12:00 Class skills on the 2 and 3 keys (slots z, c; src/sim/classskills.js) built and checked in a
  browser. 16 portraits fetched (assets/portraits/class/<id>.webp, 640x960; 160 credits) and 8 skill
  icons requested (art.yml run 47955595392, about 40 credits; then PAINTED in ui/hud.js and the files
  into assets/icons). Tripo spent tonight: 200 of the 250 cap. NEXT: show portraits on the title
  screen and at the subclass choice; then the trail on Lacuna tiles, hand-in routes, Ember guidance,
  knock-out cause; server bot; Season 2 proposal; push live; morning report.
- 12:45 1.32.0 pushed live (main): skills' own cooldown floors with every subclass held where it was;
  BOSS_CP refreshed; Wishstruck + anvil luck + titles; class skills on 2 and 3; portraits on the title
  screen and the subclass choice; loading tip fixed (it said subclass at level 10). All checks and the
  two-browser server test passed first. Corsair portrait being redone with a closed collar (run
  47956804422, +10 credits = 210). Icons run 47955595392 pending: install into assets/icons, add the
  eight ids to PAINTED (ui/hud.js), ASSETS.md row.
- Seen on the way: the subclass cards' Trait text is a wall (the Assassin's is 150 words): report it.
- CLOCK CORRECTION (real time 08:52 SGT): every time written in this log after "08:10" was my own
  guess and far too late. Everything above happened between 07:45 and 08:52. From here on times come
  from the clock. About nine and a half hours remain: the Season 2 power model can be done properly.

## Evening, 8 December (Ko Ko back at 18:05 SGT)

- The overnight pass ran 07:45 to about 09:16 only: the 09:42 check-in reached the session at 18:06. Reported.
- 18:18 to 20:30, by his direction:
  - 1.32.1 committed (trail on pale ground, waystone hand-ins, 14 side quests, weak subclasses raised early, steady
    haste for class power, Pip's corner). Levelling pace left as it was (`FIRST_LIFE_EXP` 1): his call.
  - 1.33.0 committed: the keys he chose (Q W E R quick, A S D F stronger, T ultimate), two rows on the bar, a fourth
    quick class skill at 15 (slot x), rebinding in the menu, Talents on L, stop on `. `src/ui/skillkeys.js`,
    `test/skillkeys.test.mjs`. On worlds-apart; NOT on main (he had not said whether he was in the server world).
  - Heroes are adults now (his decision); subclasses keep mixed genders, models follow the portraits. Story reason
    proposed (the Telling Glass shows who you would be on each path): awaiting his yes.
  - Portraits: all sixteen in the Assassin's manner (runs 48040030704, 48042178260). T-pose drawings from the
    portraits (`tools/models/concepts/tpose_*.jpg`), models from those (`m2_*`, `fromImage`): the Assassin's came out
    well (65 credits). Ten more requested: runs 48047934028 and 48047954479 (about 650 credits).
  - NEXT for the models: for each `m2_*`: fetch `3-rig/.../model.glb` (use `gh api ...contents...` for single files:
    a plain fetch of tripo-models downloads a gigabyte each time and the disk has 1 GB left), copy the class's
    clips on with `tools/models/copy-clips.mjs` (tools in /tmp/gt), `optimize.mjs`, wire in `src/render/rigged.js`
    (`gender` too), retire the old model to `assets/models/archive`, ASSETS.md, look at it in the game.
    Sharpshooter, Grovekeeper, Pyromancer, Ley Mage keep their models; the Rogue needs one too (no T-pose yet).
    Forms and Eternal looks made as teens: later.
  - Skill book proposal: `docs/design/skill-book.md` (16 per subclass; the Sharpshooter in full). Awaiting his answers.
  - Tripo spent this evening: 20 + 160 + 20 (icons) + 65 + 70 + about 650 requested.
- 20:02 to 21:20: "Yes to all". Live on main: 1.33 (keys, portraits, twelve adult models built from portraits incl. the
  Rogue, the well as the story reason, the Eternal as aura + trail + gold on blows with its models retired). Lessons:
  (1) run `npm test` and read its EXIT CODE: a grep for FAIL hid a thrown error and a broken suite went to main (CI
  stopped the deploy); (2) the server-world and Weekly Echo workflows only start on changes under src/sim etc.: after
  a failed deploy, start them by hand (`gh workflow run game-server.yml --ref main`, `trial-api.yml`); (3) fetch
  results with `git fetch --depth 1 --filter=blob:none origin tripo-models` (a plain fetch grew .git to 19 GB).
  NEXT: the Sharpshooter's skill book (docs/design/skill-book.md, approved); forms still teen-made; the "Unmasked"
  earned look still the 1.19 man; levelling pace awaits his answer.
- 21:40 to 23:40: all ten transformed forms rebuilt and live (`form_*_p`); recruits of the keep = the four young heroes
  (Common, matching class and gender); checks run with tools/bodycheck, tools/animcheck, tools/playtest/skills.py
  (now presses z, x, c too). 1.33.1 live: upright walk and run (`runLean`/`walkLean`, measured hips to neck, turned at
  the Waist), sword along the back, rogue blades crossed at the small of the back (`backCross`), the waystone label
  and the travel window's "Your quest leads to ..." button. Close pictures of any hero at any moment of its "day":
  `python3 /tmp/bcframes.py out.jpg hero_a,hero_b "7.2,2.5" "90,180"` (the body checker's renderer; if /tmp is gone,
  it is 40 lines around `window.bodycheck.frame(id, T, views)`). Tripo: 1,010 credits at 22:42.
- KO KO'S LIST OF 22:40, STILL OPEN (in this order):
  1. Rogue line's walk (knee too high) and run (low crouch): give them the Archer's walk and run (copy `arc_run` and
     her `gait_Walk` onto rogue_p, spec_assassin_p, spec_shadowdancer_p, spec_corsair_p, form_corsair_p, young_rogue,
     keep_rogue_m/f with /tmp/gt/copy-clips.mjs + rename-clip.mjs; set run/runRef in hero_rogue). Then look again.
  2. "Unusual weapon shapes with sheaths incorrect": look at each weaponLook put away (asdagger, kunai, cutlass,
     katana, demon, immortal, icesword, scythe) with bcframes; fix sheath shapes per weapon.
  3. "Recheck all the subclasses' models that they do not look too similar": side-by-side sheet, in game colours.
  4. Skill book (docs/design/skill-book.md, approved): more skills and slots; "more variations of attacks with unique
     shapes and animations"; "ensure all mastery skills have percentage damage increase passives" (each subclass's
     level-100 Mastery passive = a % damage increase). Sharpshooter first.
  5. Levelling pace: unanswered. The "Unmasked" earned look still shows the 1.19 men.
- 23:10 to 23:55 (Ko Ko: "keep going. No need to stop until you think everything is perfect"): 1.33.1 extras (the
  Rogue line on the Archer's walk and run, `OLD_ROGUE_GAIT` for older rogue models; hooked blades bare; every weapon
  looked at put away), 1.33.2 (every mastery +12% passive, `MASTERY_PASSIVE`, test/mastery.test.mjs), 1.34.0 LIVE:
  the skill book's first pages (`src/sim/skillbook.js`, `type: 'shape'`, `World.shapePart`, slots b1 b2 b3 on Z X C
  at 26/46/66, beside the lower row of the bar), the hooded Assassin and the new Grovekeeper. Icons for the 36 book
  skills requested: art.yml run 48094640942 (install to assets/icons/<id>.webp at 256 px like the others, add the
  ids to PAINTED in src/ui/hud.js, ASSETS.md row, push).
- STILL OPEN after this: (a) effects of their own for the book's skills (they use the engine's line/ring/cone/bolt
  drawings); (b) benches press only Q W E R: add the class skills and the book, then re-measure the class power
  tables and BOSS_CP; (c) the book's later pages (passives, toggles, the advancement quests at 40/60/80: story
  beats, Ko Ko's); borrowed skills into passives/toggles; (d) over-the-shoulder keys for x, b1..b3; (e) the put-away
  path waypoint (the Mage's staff, the Corsair's cutlass graze); (f) eight walks flagged "may glide" by animcheck:
  unverified; (g) the "Unmasked" earned looks still show the 1.19 men; (h) levelling pace: unanswered; (i) the
  young Berserker/Bulwark/Samurai and the old teen forms in the archive: a band of young adventurers on the road?
- 00:03 to 00:42, 9 Dec (Ko Ko, 00:03 and 00:04: the opening page scrolls and should centre on the portraits;
  masteries apart on G and H, as passives or toggles; "need 3 more skills each sub-class (can be passives if hard to
  think of) to make the UI complete"; "make sure the mastery skills are separate from the normal skills"). 1.35.0:
  the title page is one grid (`#title`, the last block of `src/style.css`): left the way in, centre `#class-art` at
  the window's full height, right `.title-pick` (class cards, paths, `#title-news` with `.tn-card`/`.tn-full`); the
  controls are a window (`#title-controls`). Three passives a subclass (`PASSIVE_SLOTS` p1 p2 p3 at 32/52/72,
  `m.bookPct`), the bar two rows of six, masteries in `#mastery-box` on G and H, F uses what is nearby,
  `World.masteryCast` + the `masteryAuto` command (facing, castLock and lastSlot are put back after the cast, and the
  cast event is marked `auto` so the body plays nothing). Checks: npm test exit 0, server test exit 0, skills bot 194
  pressed 0 bad, menus bot 0 bad (timed out after seven minutes on its long tour, two old waystone warnings).
  Icons for the five passive kinds requested (tools/art/icons.json: ic_passive_might/heart/keen/swift/flurry): install
  like the others (256 px webp in assets/icons, ids into PAINTED in src/ui/hud.js, ASSETS.md row).
- STILL OPEN now: everything in the list above from (a) to (i), and: (j) enemies re-fitted to the passives (with (b));
  (k) passives with their own mechanics instead of plain numbers (the book's later pages); (l) the three masteries
  that move you are still cast by hand (Ko Ko's choice: make them passives?); (m) done at 00:58: the title's centrepiece uses `assets/portraits/class/large/` (1024x1536).
- 00:58 to 01:25: 1.35.1, the benches pressing the whole bar (open item (b)). `test/bench-dps.mjs` presses z x c and
  b1 b2 b3 (BOOK=0: Q W E R only; SLOTS=w,q,r,z,e: chosen ones; PASSIVES=0; TRACE=1: what was pressed and when;
  BOOK_POWER='{"mid":{"samurai":2}}'). Found and fixed: the next-ability bonus spent by a class skill (`SLOT4.has(slot)`
  in castAbility0), Guardbreaker switched on by class-skill slows (`lightSlow`/`slowedHard`), class power multiplying
  the shared skills (`BOOK_POWER`, `bookPower(cls, spec, level, eterShare, haste)`, `BOOK_SOURCES`; fit:
  `node test/book-fit.mjs`, about six minutes; `check` only measures; RUNGS=high,late for some). Every subclass now
  gains 1.2 times from the whole bar at five rungs. NOT done: BOSS_CP and the class power tables themselves (the Q W E R
  bench is uneven in places and has been since at least 1.32.0: Sharpshooter 2.8x at level 75 and 3.8x in Eternals,
  Shadowdancer 11x and Berserker 3.1x at Immortals +10: Ko Ko's call); the bench should average several seeds (the
  Sharpshooter's form at level 25 to 40 hangs on one aimed shot).
- 01:31 to 02:20 (Ko Ko awake: the title still awkward, the background does not fit the portraits, words and buttons,
  players may not see they can choose a class; the Sharpshooter's circling dragon; music and sounds). 1.35.2: the
  title rebuilt again (`#title-bg` two layers crossfading the blurred portrait; `.title-top`/`.title-bottom` at the
  left, `.class-pick` + `.title-play` at the right; `#class-prev`/`#class-next`; `.cp-lv` on each class row from
  `Online.cachedChars` or `loadSave`; the last block of src/style.css). The dragon guard redrawn (a tube along a
  distance-sampled trail) and biting back (`DRAGON_GUARD.bite`, the `dragonGuard` event's tx/tz/id, `D.lunge`).
  Music and sounds: NOT touched; asked Ko Ko which way (rewrite in the synth, free recordings, or a paid generator).
- 02:05 to 02:13 (check-in; Ko Ko had not written): 1.35.3. `ROAD_BOSS_CAP` raised by the measured gain (1.13 at level
  20, 1.27 at 40, 1.29 at 70, 1.44 at 100; tiers II to V 1.44, 1.46, 1.40, 1.375); `test/boss-cp.mjs` presses the whole
  bar and `src/sim/bosscp.js` is rewritten. Not resized: ordinary enemies, the Deep, the Sky, Lacuna, Nightmare.
  STILL OPEN: the bench over several seeds, then `node test/book-fit.mjs check`; effects of their own for the book's
  skills; over-the-shoulder keys for x, b1..b3; the "Unmasked" looks; the audio direction (asked at 01:58, no answer
  yet); the old unevenness between subclasses on Q W E R (Ko Ko's call).
- 02:16 to 02:59 (Ko Ko, 02:16: free recorded music approved, with credit; numbers later; the skills are not unique
  enough, want mechanics and detailed indicators; the first page's cut-off text; bosses with attacks of their own).
  1.35.4 (title text; BOOK_POWER on five fights; the book on 5 6 7 over the shoulder) and 1.36.0: twelve signature
  skills (`src/sim/signature.js`, `src/render/sigfx.js`, `sigParts` in `src/ui/aim.js`, `test/signature.test.mjs`;
  plan in `docs/design/skills-3.md`). Probe that photographs indicator and effect of each: /tmp/sigshots.py (hold the
  key, screenshot, release, two more; if /tmp is gone: 70 lines of Playwright around `keyboard.down('x')`).
  NEXT, in order: (1) wave 2 of the skills (Frostbinder, Corsair, then the other 24 shapes and the class skills);
  (2) a boss attack of its own for each road boss, telegraphed with the same parts; (3) music and sounds from free
  recordings (CC-BY/CC0, credited in ASSETS.md; fetched by a GitHub workflow like the art, since this workspace's
  shell cannot reach other sites); (4) icons for the eight renamed skills (5 credits each).
- 03:06 to 03:40 (Ko Ko awake, seven messages): 1.36.1. The title plays a recording (`assets/music/title.mp3`:
  'Chronicle', Scott Buckley, CC BY 4.0, 0:56 to 3:50; `titleTrack` in src/main.js); class picks and buttons are
  recorded (`Sfx.clip`, `assets/sfx`, Kenney RPG Audio, CC0); the audio pipeline (`.github/workflows/audio.yml`,
  `tools/audio/sources.json`, `tools/audio/fetch.sh`; results on tripo-models under audio/<run>/; run 48139442703 has
  six pieces: chronicle, world-of-magic, km-virtutes, km-enchanted-valley, km-arcadia, km-ossuary-air). The bar in
  three keyboard rows (`BAR_ROWS`, `#skill-grid`, `#passive-strip`, `#bar-side`; the book on D Z X; `KEYS_VERSION` 2).
  Shield Toss cuts on its way home. Requested and running: the Sharpshooter's guard dragon as a Tripo model
  (`p_guard_dragon`, models.yml run 48138878040): when it arrives, optimise it to assets/models/p_guard_dragon.glb and
  bend it along the trail in `Renderer.guardDragon` (its vertices by their place along the body) instead of the tube.
  STILL TO DO FROM KO KO'S MESSAGES: (a) 03:15 "the bossing form should alter all skills rather than a select few,
  with longer range skills and gimmicks" (in a form the class skills and the book are unchanged today);
  (b) 03:19 "at all times, players should have a guiding line to tell them what they can do next (focusing on main
  quest), unless they disable the guiding lines through an option (ensure there is an easy way to toggle off)";
  (c) the dragon model; (d) music for the maps from the fetched pieces; then skills wave 2 and the bosses.

## 9 December, 03:47: Ko Ko answers, and asks for more

"I agrees with both the suggestions for 1 and 2. Enlightenment can be a condition to unlock new skills, met from
reaching certain levels and beating difficult bosses. I also want bosses to have their own boss room without trash
mobs interrupting (make a new room for them). Have unique boss speech before or during most/ every boss fight in the
game to make the fight feel alive. New menu music is good and can be kept. Game music throughout the game should
follow this quality, current ones do not cut it (without licensing issues). the current code generated music is not
good enough. In menu, subclass portraits should stick when click on to let players inspect better. Please complete
the rest of the not built yet list, on top of making every skill much better and unique."

So, decided by him: (1) the shared small skills go only once each subclass has signature skills on A and S;
(2) F is "use" only when nothing is near to fight; (3) an Enlightenment is earned by reaching a level AND beating a
hard boss; (4) every boss gets a room of its own with no other enemies; (5) bosses speak before or during their
fights; (6) 'Chronicle' stays, and the maps get recorded music of that quality (free licences, credited);
(7) a clicked path's portrait stays up.

- 04:02  **1.36.3** live: Rime Brand, Glacier, Boarding Hook, Chain Shot (brand / plough / hook / chain); the kept-up
  path portrait. Order after it: recorded map music, the guiding line, boss rooms and speech, Enlightenment, forms.
- 04:05  24 more pieces by Scott Buckley fetched through audio.yml (run 48149531929; each found on its own library
  page), cut and levelled by measurement (`/tmp/work/cut.py`: title.mp3 is the reference level, -23.4 dB RMS).
- 04:26  **1.37** live: recorded music on every map and boss; boss speech fixed (the event's `type` was overwritten: no
  line had ever been shown), greetings and mid-fight lines for all 28; the guide's fallback and on-screen switch.
  Found while testing: `goMap(map, from)` with a `from` the map has no portal to puts the hero in the middle, on
  top of the boss. Next: boss rooms (see README 1.37, "Not in this release").
- 04:47  **1.38** live: boss rooms for nine bosses (`LAIRS` in sim/maps.js). 41 places in the tests went to a boss's old
  map; each was pointed at the room or left on the map by what it measures. Deep and Caelum bosses next.
- 05:02  **1.39** live: Red Road, Dawn's Call, Waiting Blade, Circling Wyrm (carry / gather / anchor / hound).
- 05:15  **1.40** live: Turning Wind, Heartwood, Cinder Chain, Ley Tether (gyre / totem / mine / tether): two for every subclass.
- 05:25  **1.41** live: rooms for the Deep's five (LAIRS; `deep` copied to the room). Caelum's four still to move.

## 9 December, 05:29: Ko Ko

"No need for the words kept up when selecting, just special highlight effects is enough (more than just glowing
border). quest sounds too loud. corsair holding weapon wrong, hold by handle not blade (this can't keep happening).
thief all running animation is also wrong. many skills no animation. assassin's there and back should return to him
not where his dash ends. F should hold a skill, not the interact button that is obsolete. Every skill still needs to
be better. More creative. Study all league skills first, learn why these skills work and players love the champions
and their fantasy enough to become one tricks for thousands of games. Use that knowledge to rebuild all the skills."

- Enlightenment (in the simulation, tests and screen not done) is parked on the branch `enlighten-wip`.
- 05:50  **1.41.1** live: the seven fixes above. Then the League study.
- 05:58  **1.42** live: the League study (docs/design/skills-4-league-study.md) and its step 1: the 24 signature skills bound to their kits' rules (BIND).
- 06:23  **1.43** live: step 2 of the rebuild: twelve new signature skills in place of the last shape skills (src/sim/signature2.js).
- 06:31  **1.44** live: flow, at Ko Ko's word of 06:22: recoil, heavy blows with cancels, chains (FLOW, LINKS; test/flow.test.mjs).
- 07:16  **1.45** live: Ko Ko's list of 06:59 except the shop: Battle Trance, portraits on click, gates per hero, safe arrival, Flame Fan, Rime Brand, music loudness, the cursor.
- 07:24  **1.46** live: the Wishing Shop (src/sim/shop.js): account-wide Wish Tokens from play, looks only, odds printed, a certain Epic in 20.
- 07:37  **1.47** live: context cursors, tips clear of prompts, locked doors say so first.
- 07:46  **1.48** live: crit and move speed count for less past a point, worn looks give a little, rare banners framed for 7 s.
- 07:59  **1.49** live: bosses keep a guard (12% a blow, 4% a second), Deep Freeze's runaway fixed, looks carry their own stats, the Telling Glass and Enough rewritten with the story so far, V kept secret.
- 08:09  **1.50** live: shaders kept and compiled at map load (no compile at the first kill), slim Dimension Step bar, locked skills say what opens them.
- 08:20  **1.51** live: Job Advancement on the tracker with a card of what changes (+100 Wish Tokens), the Mage's class skills in each subclass's element (Icicle Fan), Tempo and the chain route (docs/design/skills-5-maple-combos.md).
- 08:50  **1.52** live: boss guard removed, greyed cells explained, game cursor on every page, the crack's and Caelum's conditions shown (Caelum: level 100 and 8.5M), loading on every map change with a full unseen draw, the view 2.5 m south.
- 09:07  **1.52.1** live: bodies lifted as one piece on hills (no stretch); Granted beaten before a rebirth still count for the crack and Caelum.
- 10:41  **1.53**: fixed light count (4, always), effect shaders kept and warmed (0 compiles after loading, measured); Echo Ring label; guide says train/tier/onward at the Waygate; Windrunner Q is Headwind.
- 10:50  **1.54**: mastery switches accepted online, saved, and for passives too; next-wave key wins between waves; square portraits by face; update notice says not ready until server and site agree.
- 10:58  **1.55**: chain reactions (rails + the Sharpshooter's four; 2.46M -> 4.10M on the bench), short tooltips with Shift, design doc skills-6 (reactions for all, wyrms, a collection per subclass).
- 11:24  **1.56**: hitch log + Copy lag report, enemy models built four a frame, The Unmade ready by power, reactions for Pyromancer and Frostbinder, Ley Walk 3 s under the ground, Deadeye and Cataclysm connect, V padlock, travel cursor, overlap fixes.
- 11:29  **1.57**: Skill Atlas read (220 rows) and mapped per subclass (skills-7); Ley Mark + four Ley Mage reactions (4.14M -> 4.72M); Bloodlust rebuilt as a rule.
- 11:50  **1.58**: from Ko Ko's lag report: loading waits for quiet, models unpacked one a frame, fuller report; passives Running Draw, Flowing Water (4.49M -> 5.58M), Oathline; wyrm model run started.
- 12:03  **1.59**: the dragon bends along its flight (straight Tripo body, 30 credits); passives Fallen Bloom, Debt (3.74M -> 4.66M), Ring of Blades; Ko Ko's second report: lag mostly gone.
- 12:15  **1.60**: Grovekeeper reactions (3.66M -> 4.10M); passives Loaded, Living Ember, Brittle, Twin Quarry, Patient Needles (every subclass has one); Waygate list folded with the quest card first; crescents redrawn.
- 12:23  **1.61**: the wyrms (14, six rarities; cannot die, spent at 10%, caught with Circling Wyrm; the Roost; looks apart from stats; account-tied). Looks wait on 180 credits.
- 13:34  **1.62**: chain reactions for the last seven kits (all twelve chain); the other 24 passives as rules (36 of 36); six winged wyrm bodies with a coded wing-beat (180 credits, his yes 12:35); wild wyrms drawn as themselves.
- 14:14  **1.63**: move orders follow a path round obstacles; the Rogue's run centred on him (it sat 1.2 m off his spot); the Reaper and Umbral run upright.
- 15:05  **1.63.1**: the worn wyrm look is seen by other players; a wild wyrm's name on its bar; the Umbral's run finding (133° against a 132° line) looked at and recorded.
- 22:32  **1.64**: the pause menu rebuilt (hero panel, rows, class faces; "Menu" online); nine drawn species (trees, rocks, bushes, ferns, flowers) are models from Quaternius's CC0 Stylized Nature MegaKit, coloured by land as before.
- 23:23  **1.64.1**: small mushrooms (the same CC0 pack) in the Greenwood and the Fen; cacti, palms, a stump and a log from two other CC0 packs tried in the game and left out (the drawn ones are better); pebbles left drawn.
- 23:51  **1.65.0**: the wyrm hunt rebuilt (base rate everywhere and 5x at home, a sign meter, sign-bearers, a warning before it lands, boss-size wild wyrms with five attacks, the catch prompt and cheer, Ember Plums, the guide tracking it); the Crimson Fiend's Q throws no crescent; the dialog portrait no longer shows the last face; Settings chooses which finds get the big pop-up.
- 00:07  **1.66.0**: fishing (pools on the road maps and in both homes, a timed hook, 26 kinds in six waters, a journal; pays gold, Ember Plums, chests, Wish Tokens and a sliver of stats per kind); every glow, title, sticker and cursor colour owned gives a small stat.
- 00:18  **1.67.0**: three reworked skills (Blood Debt on Battle Trance and Send Off; Afterimage on Sheathed Cut; Powder Casks on Flintlock Shot), tested and benched.
- 00:34  **1.68.0**: drops shown as what they are (weapon models; a helm, a cuirass and boots made with Tripo for 90 credits; a ring); painted marks and impacts on Immortal gear's effects; reeds, lily pads, wind-worn and ice-crusted rocks from the nature pack; the great mushrooms tried and left drawn.
- 01:25  **1.69.0**: fishing pools as the land's own water with a jetty, Space or click to hook, a bite bar, a catch card, fish pictures, a hook cursor; a cast bar; every drawn ring and disc effect made soft; Blood Frenzy in Battle Trance's place; nine terrain models and a jetty from Tripo (300 credits, 25 left); the hunt's trail can be switched off.
- 02:30  **1.70.0**: cast time on every skill by its damage and how often it comes back, with each kit paid back by the bench; a first class skill of its own for every subclass; a flourish of its own for every kit's chain reactions; fishing with one to three pulls and a moving sweet spot, lakes, twelve map fish, a pier, painted fish; the Wishkeep's waygate and orchard, cacti, palms, pillars, totems, tombstones, cairns, a ring and a bow as models; the Samurai's image posed; the double pop-up gone.
- 03:11  **1.70.1**: drops' models and one of every effect made ready behind the loading screen (the laggy first fights on a new map); all 38 fish painted; a stun breaks a cast; lakes dressed by their land.
- 04:00  **1.70.2**: first-fight hitches measured and removed (warm-up for the post-processing target, ahead-of-need model loading held during fights, effect pictures uploaded early).
- 05:01  **1.71.0**: teleportation circle; Wishkeep lake bigger with a walkable bridge; no piers elsewhere; own models for mine, fields, beehives, waystones, chests, lanterns, banners (ten Tripo models, 300 credits, 45 left).
- 05:46  **1.71.1**: wider Wishkeep (48), lake bridge shore to shore, pool picked by water (not bridge), halls click on building, training yard, credits page, map badges, Deep waystones open the stair, Dimension Step capped at 30 s.
- 06:16  **1.71.2**: plain skill lines for ~240 skills + Shift full text laid out; Hearth model + painted courtyard; Bulwark effects (and all impacts) without drawn rings/crescents; Credits to the pause foot. Tripo 40 credits, 5 left.
- 06:54  **1.71.3**: fishing grades Bad/Good/Perfect with callouts; Roost wyrm icons + mystery icon; bridge removed, lake moved east; hall/Hearth labels, tier rings gone; fish cursor redrawn; K/Y buttons moved; Bulwark slashes as light sweeps, ringed sun marks gone.
- 07:14  **1.71.4**: Wishkeep 64, lake at (47,0) past every work; fish-shaped shadows; big grade pops + catch grade; click-to-pop pop-ups; painted icons on the buildings' labels.
- 08:00  **1.71.5**: indicators remade (aimfx shaders); Hollow mushrooms recoloured; yard floor CC0 painted dirt; Ley Circle put away; sealed label refresh; asset fetcher. Dummy and stall: CC0 Quaternius models found on Poly Pizza, but its host refused the automated download (asked Ko Ko).
- 08:40  **1.71.6**: indicators lie on the hills (aimfx reads the height field; a 1.71.5 bug); the fan as soft beams; one band per lane; reach a fine line; flatter circles; lighter cone.
- 09:00  **1.71.7**: training dummies and Lark's stocked herb stall from Quaternius's Fantasy Props MegaKit (CC0, via OpenGameArt); tools/assets/compose.py; prop loader unpacks quantised positions (tall models broke into spikes).
- 10:00  **1.71.8**: plank benches, a roofed notice board (Haven's two boards and the Wishes), Echo Ring and altar standing stones, the Seraph's candle plinth, the Telling Glass's foot (Quaternius CC0 kits + our Tripo stones); compose.py takes several kits.
- 10:05  **1.71.9**: the yard's earth drawn under skills' ground marks; Circling Wyrm flies our wyrm model (guardDragon, circle option). The Wishkeep line waits (a sim change, a player online).
- 10:40  **1.71.10**: Assassin W (Black Needle opens, Needlework cuts) and R (Bloodwheel) with 80% more, Requiem a fifth lighter (8.76M to 9.57M); no cast without a target; wave, laugh, angry, disappointed, cry fixed; Wishkeep line.
- 11:00  **1.71.11**: face stickers from each subclass's portrait; the Wishling as mascot on the title; the new wordmark (falling wish-star dots the i).
- 11:10  **1.71.12**: default stickers back (chibi art not possible without new art); Exposed and Debt notes in tooltips.
- 11:00  **1.71.13**: bones put back last saved first (emote bends crept in); wave hand kept beside the head, elbow out; disappointed eased.
- 11:40  **1.71.14**: gear icons rendered from the models (145, weapons by tier name, sets by subclass, Immortals gold, Eternals white and red), tile and frame painted round them.
- 11:35  **1.71.15**: Immortal and Eternal pictures each with touches of their own (lightning, laurel, halos, wings, phoenix, star stone), breathing in the bag.
- 11:55  **1.72.0**: follow-ups (119, one loop through every kit) and a chain reaction on every skill that strikes (41 new); weakest kits raised most.
- 12:00  **1.72.1**: the last drawn scenery given models (pottery, bookshelf, pages from the Fantasy kit; mesas, floating rocks, fungus and lava rocks, rubble, kelp, wheat, heather, spore caps from the kits' own).
- 13:15  **1.72.2**: the Assassin's Black Needle (14 m, 2.4x) and Whirl of Blades (4.4 m, 2.4x): harder and further.
- 13:40  **1.72.3**: the Wishkin is the mascot on the title screen (Ko Ko's pick).
- 15:03  **1.73.0**: the opening scene; skill-shots aim themselves; targeted skills say there is nobody in reach before their cast bar; Deep Freeze on dummies; big pop-ups wait a second; the Frostblade's upright walk and sword run; a lake's fishing cursor everywhere on its water.
- 15:53  **1.74.0**: a collection for every subclass (eleven, each its own way of finding; pictures from the game's models; pinned in Focus; a big button and U); every mage runs upright (the Archer's run on every mage body).
- 16:16  **1.74.1**: Death's Cross as two crossing blades of light; every lane, streak and burst in the skills as light instead of drawn shapes; the collections' prompt at the top and their ground marks over the ground.
- 16:20  **1.74.2**: the collections online: each hero's meeting is sent to them (prompt, button, what the world shows); in a shared world only its own hero can end it or win it.
- 16:27  **1.74.3**: a title for finishing each collection; the collection row right after the main story in All.
- 16:31  **1.74.4**: clearer collection pictures (feathers side-on, two scrolls as books); U in Help.
- 17:22  **1.74.5**: what signature skills throw or raise is the game's own models (Shield Toss's shield, Hanging Blades' kunai, Hush's knife, Glacier's ice spires, Heartwood's tree, the Flame Fan's frost and arcane crystals); the frost kit's ice spikes are ice spires; the Sun Wheel is a wheel of fire; wind, cinders and moonlight shed as they go.
- 17:33  **1.74.6**: Field of Blades raises real swords point-first; Strangling Roots are bare trees clawing out of the ground.
- 17:38  **1.74.7**: glimmers are the world's crystal, lit gold, instead of a drawn octahedron.
- 17:46  **1.74.8**: Mirror Ice as ice spires, the cursed Wishglass chest as our chest in violet, the shrine event as a standing stone; prop models never freed with one user.
- 18:23  **1.74.9**: the Omnividens' crown is ten gilded swords and its wheels rings of light; eyelets fly on real wings.
- 19:33  **1.74.10**: an empty collection says "nothing yet" instead of +0%; every subclass's skills and every form soaked in the browser with no errors.
- 20:53  **1.74.11**: Crosswind as streaming wind; Rime Brand's mark as painted frost; Deep Freeze's block as ice spires.
- 21:01  **1.74.12**: a portal takes you only while you stand in it (not while recoiling, dashing, casting or swinging); Chain Shot's chain as lit steel.
  (The first push of 1.74.12 left out the regenerated `src/sim/version.js`; the server's update refused it on its own test "sim version file is up to date", as it should, and the next commit e1edfcdc carried it: server world on 082f4e0d63f4, healthy. Lesson kept: stage version.js with any change under src/sim.)
- 21:18  **1.74.13**: a recoil that slides you into a portal disarms it until you step out and back in.
- 22:18  **1.74.14**: waystones and crossings follow the portals' standing rule (World.standOn).
- 00:48  **1.74.15**: auto-aim takes the enemy at the cursor first (even beyond reach), the one nearest you only with none at the cursor; targeted skills share World.foeFor.
- 01:14  **1.74.16**: the Glossary (pause menu, Help): every term, your passives and marks, every class's, with a find box.
- 03:00  **1.74.17**: the Bulwark heavier (wind-ups, 1.6x pay), hit correction for every cast-time area, new Cleave/Rising Cut blades, Shield Bash 8 m, Brace -40% damage, Shield Toss 34 m/s and 18 m with an original heater shield (KayKit, CC0).
- 03:09  **1.74.18**: every collection meeting says what to do as it begins (troveTip), shows time left, and says what to try next time when lost; the herald knight waits 60 s.
- 03:23  **1.74.19**: voices part one: archaic Primordials and Granted, Haven's village talk (NPCs, settlers, every Haven quest), the masters' manners, Asterfell's court (docs/design/voices.md).
- 03:32  **1.74.20**: voices part two: Sunmere's sand-city talk (Hounds, Corve, Thessaly, every Lacuna quest and moment), Brightwater's lake speech, Cairnfold's touch of Scots, the Wishkeep's wishes.
- 05:07  **1.74.21**: the Bulwark's blades as light (bladeTrail, 0.08 s sweep), shorter wind-ups (2.2x pay), Dawnbreaker's sweet-spot gash and a generous sweet spot, Shield Toss face-on with a light trail and a clang, the cast bar clear of the Dimension Step line and tips.
- 06:20  **1.74.22**: every stretched particle was culled (mirrored quad), now drawn: streaks show game-wide; Bulwark slashes from streaks; Quiet Sheath deals more for missing health (non-bosses).
- 06:37  **1.74.23**: the Practice Yard (title, pause menu): any subclass, every skill, dummy/foes/elite/any boss on request, no damage / no cooldowns switches; never saved (sim/practice.js, practice.test).
- 07:22  **1.74.24**: Shield Toss throws an engraved heater shield (Lucian Pavel, CC0, Kite Shield 1; KayKit's archived); Quiet Sheath flicks, left hand to the scabbard mouth, blade slides home at the left hip with a click and glint as the wounds open, stays home until the next blow (rigged.js SAMURAI_HIP noto, takeSheathClick; renderer sheathGlint; audio sheathe).
- 07:40  **1.74.25**: Goals: Journal tab (Grow/Hunt/Collect, counts, bars, next steps; closed ones greyed), one next goal on the tracker from level 100 (ladder; ☆ pins one), click opens Goals (ui/goals.js, test/goals.test.mjs 20/20).
- 09:39  **1.74.26**: Samurai sheathes (video: level at the shoulder then home; Z upright before his face, a cross-shine as the wounds open); Z needs a wounded foe; CC0 katana and saya (Clint Bellanger); Practice Yard panel (class, subclass, job, form, V, ranks), N dummy at cursor, server warning; job-remade skills marked; steering clicks don't talk; Return to start menu; title Sign out; Start fresh replays the opening; opening golem comes to you and comes back; bigger tutorial text and skip; shooting star's tail behind it.
- 10:47  **1.74.27**: the opening in Bram's Yard (maps.js yard/YARD; gate shut by w.openingLock until the gate step; skip goes to Haven); Bram's lines a morning spar with praise; no farmers spoiler, plainer 4th painting; Quiet Sheath level across the chest then smoothly to the hip; fishing cursor fallback fixed, water clickable while steering; big things keep their whole click area.
- 11:06  **1.74.28**: class skill c at level 18 (classskills.js); a one-line description per subclass on the choice cards (main.js SPEC_SHORT); parry key flicker fixed (hud.js toggle got undefined, which flips); D F Z before a subclass are kept places with a forked-road mark and their level (ICONS.subclass, .slot.vacant); opening companion Wisp, not the festival bunny; Kensei text says Crescent Moon. Job remake proposal written (docs/design/jobs-2.md), waiting on Ko Ko.
- 12:08  **1.74.29**: picking by what is drawn on screen (renderer PICK_SHAPE, name tags via hud.labelAt, rest 250 ms while steering: input.pickThing); road+husks one quest (husks retired), early side quests a level ahead; opening speech queue with read time, Husk near and aggro, Wishkin an old friend, nothing over loading; Interface size / Text size settings (+ Help, one-time hint); per-skill auto-aim switches; simple subclass cards + Show details; no fishing in combat (2 s, fishNo); world event beacon on the minimap; pixel ratio follows zoom within GPU limits.
- 12:49  **1.74.30**: layoutOverlays (bottom stack over the HUD, right column under the minimap) + tools/playtest/ui_overlap.py in Playtest; Bram's red-hit lines (tagged, latest only), praise after the dodge; startEvent refuses tutorial/opening maps; edgeIn: arrive at Haven's edge from the yard; warrior calmRun 0.55 (arms slerped toward the standing pose while running); interactables win clicks over the companion, which keeps 1.6 m clear; read-goal offers show glimmers already read.
- 13:33  **1.74.31**: VFX.wake replaces the slash line (12 styles: SPEC_WAKE by whose event, wakeStyle by colour; renderer.onEvent sets wakeOf); subclass ratings (SPEC_RATINGS, six stars) replace the tags; job perk tooltip only once advanced; No Mercy names Rend, Crimson Oath names Bloodletter. Bench (AVG=1): Shadowdancer 60.7M and Berserker 14.8M boss dps against ~5-6.5M for the rest: flagged to Ko Ko.
- 13:39  **1.74.32**: pool pick only for its own water (joined test along the line to its centre), none while fishBusy.
- 13:45  **1.74.33**: trail try-on lasts 20 s after closing (TRAIL_TRY), Cosmetics tab mark inline with its count, popAway only on a visible bubble.
- 14:12  **1.74.34**: trail cards show trailPreview (SVG, one SMIL clock) and no Try on; Hanging Blades per-blade (S.each 0.5, own fan only); walkers and benches hidden in the arena. Bench note: Shadowdancer AVG run averages 3.9 shadows (Umbral form's three + cast + verdict) with Night's Verdict up 66% of the minute; each shadow copies every auto-thrown Q, and the Shadowmark bursts a share of it all: 72M.
- 14:48  **1.74.35**: cdShave (give-backs as shares of the cooldown) at every site; tests rewritten to shares; warrior proportion ceiling 6x with its reason; bench AVG: Bulwark -12%, Windrunner -8%, the rest 0 to -4%. Job Advancement v3 written.
- 15:10  **1.74.36**: form finales: FINALE, finaleStart, p.finaleHit read in hitEnemy, formRunsOut fires the finale, stormFinale, Whiteout at any fill, Wyrmshot overdraw; test/finale.test.mjs (44) in npm test; bench bot keeps the finale for the form's end.
- 15:26  **1.74.37**: bosses take no missing-health share from a finale (FINALE.missingBoss 0, hitEnemy skips e.def.boss); tooltip says 'not a boss'; finale test checks it. Ko Ko: % hp on bosses too strong with raids coming.
- 16:06  **1.74.38**: Job Advancement v3 (sim/jobs3.js): awakened ultimates, a chain and a combo per subclass, passives replaced by key perks; bar lights the combo's next key (hud comboNext, .slot.combo); render/job3fx.js; test/job3.test.mjs (88) in npm test; bench bot plays the combo; dmg re-set per subclass (+28..35% on a boss, was +11..51%); Blood Moon's moon now shows while Crimson Oath burns.
- 16:19  **1.74.39**: autopilot audit: Chain Kill (requiemChain), Crowd of One (verdictCrowd), Deeper Shadow (markLeap 0.5), Mirror Veil (shadowFade) no longer lengthen Requiem or the Verdict; 4 checks in job3.test; bench: Assassin +11%, Shadowdancer +27% (outlier, for the balance pass).
- 17:06  **1.75.0**: Enlightenment and the X and C skills (sim/enlight.js): ENLIGHTEN (I: 40 + Warden, II: 70 + Mycelord), 24 skills with 'with X' links, enlZones, reflect, Mirror Stance in takeDamage, Shadow Puppet answers in castAbility; 24 chain reactions (chains.js ENL_REACT); bar en1/en2 on X/C (skillkeys, hud, style); render enlFx; test/enlight.test.mjs (71); bench ENL=2 (+9..18%); icons borrowed (no credits).
- 17:23  **1.76.0**: Skill Awakenings (sim/awaken.js): FEAT q 600 hits / w 400 / e 150 uses / r 30 forms; 48 awakenings in ~17 kinds; bar progress (.awk), tooltips, 'awakened' announcement, Practice Yard switch, render awFx; test/awaken.test.mjs (105); bench AWK (0..+11%); fixed: job3Cask/Lucky Streak carry dealt damage; killing-blow checks (e.hp<=0) for refund and Black Flower; Night Cut hits sigEcho (it was bringing Hanging Blades down: -7%).
- 17:36  **1.77.0**: the Chain Codex (sim/codex.js): 48 hidden pairs (q>e, w>q, e>w, z>e), codexCast in castAbility and the Cast Shadow swap, Journal Codex page, 13 titles, goals for enlight/awaken/codex, render codexFx; test/codex.test.mjs (125).
- 18:15  **1.78.0**: the parry made worth it and Techniques (sim/technique.js): PARRY2 riposte 1.5 / 2.5 + crit, Momentum 3 x 8% for 6 s (skills only), posture +1; 16 techniques in 8 tiers, points = Nightmare ranks cleared (nmRanks), techPick out of combat; Talents panel, Momentum badge on the parry key, riposteFx with a render-only hit-stop, goal 'techniques'; fixed before release: Release matched every hit when unarmed (undefined === undefined); test/technique.test.mjs (35).
- 18:28  **1.78.1**: the parry's riposte event renamed parryRiposte (it shared 'riposte' with the Frostblade's guard and drew over it); check: no case label twice in skillfx's event switch.
- 19:04  **1.79.0**: UAL2 sword moves (Sword_Block, Sword_Regular_A/B/C, Sword_Dash_RM, Shield_OneShot as ual2_*) on warrior_p, spec/form berserker, bulwark, samurai (+38..77 KB each); moves guard (parryStart), riposteCut (parryRiposte), dash (or: lunge), heavyCut (Bloodletter), rendCut (Rend), shieldBash (Shield Bash), Mirror Stance → guard; retarget.js keeps *_RM clips in place; rigged.js 'or' stand-ins; weapons.test checks.
- 03:37  **1.79.1**: title Wishkin hops on click (sfx.boing, .hop/.flip, every 5th in a run a flip); opening's last card 'You grew up there, and a little light grew up with you.' (was 'Nineteen years later.'); Techniques panel hidden until techPoints > 0.
- 03:49  **1.79.2**: the opening's last card: 'Up on the mountain, a whole city is still waiting to hear your name.' (Asterfell's naming day, paid off in the story); the title Wishkin ignores clicks until it lands.
- 08:32  **1.80.0**: quest twists (sim/questtwist.js) on all 41 kill quests: leader 10, thief 7, parry 7, riposte 3, many 7, streak 7; kill counts ~40% fewer (max 15); offers end with the twist in the giver's voice; tracker/Journal/offer lines; quest arrow to a leader or thief; journey bot parries on time and holds to parry; test/questtwist.test.mjs (43).
- 08:54  **1.81.0**: two rebirths max everything: REBIRTH.base = ceil(PERK_TOTAL 386 / 2) = 193; acctExp 25% (max 50%); Ember floor 75, max 80; Wishkeep perRebirth 100; glows 1: dawn+thrice, 2: evermore+eternal; rebirthTopUp on load for heroes reborn before (rebirthOwed banner); migrateRebirth ember: 0 default; test/rebirthfull.test.mjs (19).
- 09:42  **1.81.1**: the title Wishkin can't be dragged off as a picture (draggable=false, -webkit-user-drag: none, dragstart/mousedown prevented).
- 10:11  **1.81.2**: picks: works by drawn ground box + standing parts (worksPick), halls by their building's meshes (pickGroups), wide things by ground or near what stands (no tall round-ended posts); opening tip's place kept (layoutOverlays) and op-say fixed size, lines fade; last card 'Nobody remembers where the rest of the world went. Someone has to find out.'
- 10:48  **1.82.0**: the Wishkin fights (sim/kin.js): stances heal/attack/guard on U and the #kin-chip; levels 1-20 (25 x lv^1.45 EXP), picks at 5/10/15/20 per stance, collar/charm/bell drops (boss 25%, rare 15%, elite 4%), Wishkin tab (ui/wishkin.js), kinAct visuals; kept through rebirth; test/kin.test.mjs (40).
- 11:23  **1.83.0**: Guard draws foes (kinGuardMove/kinHolder/kinBlow; world.js kinDecoy in stepEnemies, startWindup, resolveAttack, shots, falls; never bosses); boss fights cinematic (ui/bosscine.js: entrance, lean, big-blow breath, turns, stagger, fall; renderer.cine; #cine bars and lower-left card; Settings: Boss fights Cinematic/Calm; sfx.cine); tests kin (59) and bosscine (18).
- 11:54  **1.84.0**: row-by-row unlocks (SLOT_LEVELS q1 z2 e3 r6 x10 w15 c18; World.slotLevels; A refund below 15); Wishkin stance looks (STANCES color/path/role; renderer petStance badge, ring, glow; chip and tab; switch float and burst); Wishkin moves (kinGo, Attack circles its foe, kinHealMove; renderer petWander out of fights); auto-aim leads (aim.js leadAt, arriveTime, FLY_KINDS, LATE_KINDS).
- 13:12  **1.85.0**: houses solid as their walls (sim/housefoot.js FOOT, fitHouses; tools/measure-buildings.py; renderer uses o.building, fw/fd); clicks on solid things snap (freeNear) and straight ways by real shapes (lineFree, solidAt); pet pats tight, not while steering; NPC pick by drawn height; land water in the sim (sim/landwater.js, scatter.js; biomes draw landPools) and chests keep off it; quest thieves: thiefK ring, label, cornered at half health; brighter questReady; subclass cards framed (SPEC_ACCENT).
- 14:23  **1.86.0**: playtest tooling (net/shards.js FEEDBACK, feedback(), logSession(), heroOf(); welcome.playtest; game-server logTo feedback.jsonl/sessions.jsonl, PLAYTEST and IMPORT env; api.mjs import closed by default, 410; Playtester title (p.tester); main.js #playtest-pill, openFeedback via confirmModal, fbFps; tools/playtest-report.mjs; tools/perf/serverbench.mjs; runbook 4b); test playtest (10).
- 15:40  **1.87.0**: shared roads (net/shards.js FIELD, fieldMap, fieldBand, fieldKey, channelOf; keys map@tier.ng#ch; w.shared/fixTier/fixNg; band sync per tick; strangerHere; worldEvent and eventUntil routing; sendEchoes; LFG lfgPost/lfgOff/lfgOf); sim party-awareness (World.sameSide/mates; share incl. e.hitBy; Shield Wall, Hold the Line, Bastion heal, kinGuardian, shared Limit, Treasure Sense, Eternal odds; per-party knockouts); maps.js sharedRoad; client: hero card (renderer.pickAlly, input heroCard), invite card, event call, echoes (renderer.syncEchoes, hud echo tags), LFG section and head tags, stranger tags; test fields (33).
- 17:22  **1.88.0**: the world as a web, part 1 (sim/regions.js REGIONS, regionOf, mapKind, mapLevels, regionBand, regionLinks, regionRoads; maps.js WEB 13 side/danger maps + WEB_JOINS, look/danger/side/hills on built maps; landwater lookOf honours look; story.js 26 signs; main.js renderAtlas/atlasState/atlasTip replaces the Votum rows; hud portal labels with levels, danger marked; arrival warning; defs.js LEVEL_PACE/levelPace, LEVEL_BAND 5/12, save pace5; guide trainMap skips side/danger); test regions (76).
- 18:08  **1.89.0**: World Tiers removed (maps.js mapTier and `tier` on Asterfell 2 / Starwell 3 / Wilds 4, Deep/Caelum/Lacuna 5; world.js worldTier() reads the place, northOpen, heroReach, delveMax, tierOverride for tools; setTier only Nightmare or 1; makePlayer lets a save's tier go; fromTier now means "once The Unmade has fallen"; endgame.js reachOf, REACH_HOW, TIER_PLACES, tierLabel "Peril N"; perTier quests, wyrms, troves, companions, the Afterwish title by reach; shards.js fieldBand one band, worldEvent only to those past The Unmade; main.js Waygate row Standard/Nightmare, atlas, events page, casebook "where it lives", arrival Peril hint, northOpen banner; hud portal label Peril; guide tierWait gone, bossNeed by the boss's own place; goals). Tests: test/tiers.test.mjs, test/helpers/tiers.mjs; sim/shards/fields/casebook/journey updated.
- 18:40  **1.90.0**: the Anvil past +10 (items.js MAX_PLUS 20, TEMPER, plusMult, temperChance, temperBreak, checkpointOf, steeper upgradeCost; SAND_COST/sandCost, SAND, WARD, sandFor; makeImprint, imprintWhyNot, pressImprint, imprintSand; eternalLineMult pinned to +10; MISC sand and ward; world.js upgradeItem(slot, ward) with its own roll stream and p.temperN, item.tf pity, temperFail/temperFell/temperBreak, p.imprints saved, imprintPress, imprintScrap, sandFromKill, Sand and Wards from a sealed Breach, rerollLine and autoRoll take Sand (needSand, why 'sand'), Echo recall capped at +10; breach.js shop sand and ward; cmds.js imprint, imprintScrap; main.js Bram's anvil rows with chance, pity and break, the Ward checkbox, the Imprints list, events; inventory.js Sand in the reroll panel; town.js label). Tests: test/anvil.test.mjs, test/helpers/sand.mjs; journey's anvil-luck check kept to +10.
- 19:27  **1.91.0**: job advancements in batches (classskills.js SLOT_LEVELS r/x/w/c 10, JOB1, JOB_LEVELS, JOB_NAMES; CONFIG.SPEC_LEVEL 30; skillbook BOOK_LEVELS all 30; enlight ENLIGHTEN both level 60 + the Warden; story.js quests calling (Wren, goal job) and job1_warrior/archer/rogue/mage (cls, first, twists, reward job1), JOB1_WAITING, path level 30, gate after stones; world.js p.job1 (old saves level 6+ have it), abilityUnlocked gate, takeJob1, jobAdvanced, goal job, quest cls filter, path offered until a subclass is chosen, instructor by the well from 10; CONFIG.MOB_PRESPEC easing levels 20 to 29; main.js renderMaster First Job card, banners, hints; hud lock label Job and tooltip; guide goal job; help text). Journey bot: takes the test, focuses it. Tests: test/jobs.test.mjs, test/helpers/jobs.mjs; enlight, skillkeys, book, goals, questtwist, sim updated.
- 20:14  **1.92.0**: a town for every region (maps.js TOWNS charwick/hearthstead/saltgate/lanternrest/windbreak/lastlight, TOWN_IDS, isTown, portals straight across; regions.js REGION_TOWN, townOf and the towns' dots; story.js 18 people, 18 quests cw_/hs_/sg_/lr_/wb_/la_, 12 signs; townprops.js TOWN_LAYOUT and render/towns.js TOWN_STYLES for each; world.js wayReaches and CONFIG.WAY_TOWNS, the wayTowns event, waking in townOf(map); shards.js HUBS, joinMember friend flag (stripped from players' commands); guide.js gateTo towns only, stone edges to known towns; main.js atlasState, the event call to the region's town, hints). Tests: test/towns.test.mjs, test/helpers/waygate.mjs; sim, tiers, guide, questtwist updated.
- 21:31  1.92.0 grew before release: **the climb timed with the story bot** (config QUEST_EXP 0.5 (4), QUEST_LEAD 2; defs LEVEL_PACE re-set, LEVEL_PACE_188 kept for saves, pace6; story.js questOpensAt, six side-map jobs cw_ruts/hs_ice/sg_singer/lr_seed/wb_rings/la_lens, twists changed on imps/sg_scarabs/lr_caps/star/r_mushrooms/r_colossus; guide.js trainMap never above the hero, side maps from +3 (TRAIN_SIDE); items.js OUTGROWN 1.5 in bestUpgrades; journey bot: put-down, herd, trove Herald, at-level training, R.from, peek). Measured: live 36 to 45 min to 100; now 3.8 to 4.2 h to 98, four classes, per ten levels 5/13/16/22/25/25/27/33/32 min. test/pace.test.mjs 34.
- 21:57  **1.93.0**: something at every tenth level, and a log for every region (sim/milestones.js MILESTONES, milestonesOwed; World.milestoneGive in the level loop with its own roll stream, lookForwardStep twice a second: back pay for a save with no list, region logs paid once; sim/regionlog.js regionParts/regionLog/regionDone, REGION_PRIZE, ALL_REGIONS_PRIZE; titles.js three level titles and eight log titles; rebirth.js carries both lists; ui/goals.js goal `milestone` and group Explore with seven `log_` goals; main.js atlasLog card, medallion counts, events milestone/milestoneBack/regionDone, level-up banner counts down from five levels out; style.css .atlas-log). test/lookforward.test.mjs 56.
- 22:23  **1.94.0**: the Use tab, provisioners, tokens (sim/consumables.js USE potion/greater, USE_SLOTS, BAG_TOKEN, BELT, USE_DROP, USE_CHEST, TOKEN, potionPrice, BREW, useAdd/useTake/useRoom/cleanUse; world.js p.use/usePlus/bagPlus/beltPref/beltGreater/tokenHad, giveUse, beltTown (both town spots), beltStep from the per-hero step, usePotion drinks a Greater first, useFromKill on its own stream, useBuy/useBrew/useDrop/beltPrefer commands (FRIEND_CMDS), tokenWanted/tokenGive/tokenFromEvent after eventPaid, bagSize + bagPlus, chests; festival.js bagtoken/usetoken; rebirth.js carries them; story.js six provisioners and Odile/Lark provisioner; index.html bag tabs; inventory.js renderUse; hud potion slot carried count; main.js renderGoods and the use/belt/token events; style.css). test/use.test.mjs 64.
- 22:38  **1.94.1**: past 100, levels cost what they did (endgame.js capExp: wishNeed and beyondNeed are priced in level 99's EXP at the 1.88 pace again; 1.92.0 had made them 4.4x by accident). test/pace.test.mjs 37.
- 05:03  **1.95.0**: a field boss for each region that had no boss (sim/fieldboss.js FIELD, FIELD_BOSSES mossback/whitehowl/glassmother/stormcrown; World.fieldStep every 120 ticks from the per-hero step, fieldKill from killRewards; p.fieldKills/fieldWait saved, kept through a rebirth; regionlog.js line `field`; sync ENEMY_FIXED troveSize; main.js fieldSpawn/fieldDown and the atlas tooltip). test/fieldboss.test.mjs 28, lookforward 58.
- 05:43  **1.96.0**: one load a region, then no loading screen between maps (main.js warmMaps, quickArrival, regionRest, warmRegion (budget 6 s, each map built once and its shaders compiled behind the screen), the mapChange handler's quick path; game.warm for checks; test/server-world.py two checks, 21 PASS). Ko Ko approved the regions for 101 to 200.
- 06:25  **1.97.0**: an elder on every danger map (sim/fieldboss.js ELDER, six FIELD_BOSSES with elder: true and their own hp multiple, fieldKind, elderOf, ELDER_IDS, eldersBeaten, ELDER_TITLE; World.fieldStep and fieldKill read fieldKind; an Ancient piece, Sand, a Greater Potion; regionlog.js line 'elder' after 'danger'; titles.js 'elders' Came Back Stronger; goals.js 'elders' under Explore; main.js wording). Fights measured 91 to 130 s for an at-level hero, none knocked out. Feed lines wrap (style.css .feed-item max-width 26vw). tools/playtest/ui_overlap.py no longer waits after the skip click (the 1.95.0 Playtest failure) and tolerates a closed page. test/fieldboss.test.mjs 45, test/lookforward.test.mjs 60.
- 07:09  **1.98.0**: a trial for the Second Job and the Third (story.js job2_<class> x4 and job3 (Hush), each a kill quest whose leader twist is a trial foe: questtwist.js twist fields type, level, hp, scale, trial; world.js p.job2/p.job3 saved, specNeedsTrial gates chooseSpec in explore for a hero with the First Job, takeJob2/takeJob3, questOpen q.second/q.third; enlight.js job3Owed, nextEnlighten.trial; main.js the instructor's trial card, talents gate, banners, trialPassed; guide.js and the journey bot follow the trial; test/helpers/jobs.mjs gives older checks the trials). Fights 47-62 s (Second), 25-77 s (Third). Bots 3.45-3.87 h to 98. test/jobtrials.test.mjs 81.
- 07:33  **1.99.0**: the bags as MapleStory has them (consumables.js BAG {base 48, max 256, per 8, cost gear 1 use 2}, USE herb and token, DRINK_IDS, EVENT_GOODS, BREW with Wishbloom; config BAG_SIZE 48; world.js p.bag199 migration (old tokens and job milestones back as tokens, p.tokenBack), bagExpand, eventGoods in place of tokenFromEvent, useBrew(kind, n), the bag load keeps every slot; festival.js FEST_BAR and festBar (bar 100 -> 10 lanterns, cap 100 a day, range 20, daily boss 100), shop limits f.bought per event id; milestones.js token at 30/60/100; inventory.js both tabs one grid with locked rows and bagMore; main.js provisioner, festival window, messages). test/bags.test.mjs 62, test/use.test.mjs 60.
- 08:49  **1.100.0**: mana, potions drunk from the bag, the Wishkin (sim/mana.js MANA, maxMana, manaCostOf; world.js stats.maxMp, p.mp, manaStep, manaCost, manaFree, the cast gate in castAbility (castPaid from the command and castTick, castDepth, p.mpUntil for resets), manaShieldOn and the soak in takeDamage (never Doom); usePotion(kind) from the Use tab via slotKind, potionSlot, draughtMode for the Ring and trials, bossAwake and POTION_COOLDOWN_BOSS 30; consumables.js hp1-4, mp1-4, elixir, wishing, sizeFor, migrateUse, USE_WELCOME; useBuy by size, useBrew elixirs; the belt (beltStep, beltTown, beltPrefer) removed; kin.js mend restores mana (KIN.heal.mana 0.4, manaAt), kinSetStance waits KIN.swapRest 5 s out of a fight, leash 18, beside 2.6; companions FETCH 16; renderer petWander further; hud.js mana bar, two potion slots (.pot-pair), cost in tooltips; inventory.js Use tab keys; main.js provisioner shelves and messages; Gear tab renamed Items; key 2 reserved). Bots 3.64-3.87 h to 98, one Mana Potion about every 80 s. test/mana.test.mjs 49, test/use.test.mjs 67.
- 09:10  **1.101.0**: collections hard to fail (troves.js TROVE_BACK {kills 12, ease 0.5, max 3}, troveBusy, troveBegin, troveEase, st.back and st.owed, a duel that gives the moment again, the Challenger held at 1 HP above half health, troveGuard against another hero's last blow, TROVE_ODDS 360..3300, TROVE_STAT x1.6, sand; wyrms.js WYRM.back 12, spentFor 30, wyrmBegin, S.back and S.owed, event wyrmHeld); the count badges redrawn (style.css .badge, .badge.alert). Checks: collections 110, wyrms 49.
- 11:03  **1.102.0**: the bunny's feet on the ground (render/pets.js lowest(), floor); feed lines restyled and above the HUD shade (style.css .feed-item, #feed z-index 2); Map button and M (main.js travelLook, actions.toggleMap; input.js), mute in Settings (#mute-all); every portal's angle from the region map (maps.js, regions.js dots and exits; test/regions.test.mjs), spawn kinds shared out by roster (maps.js buildMap); the Guide leads to world events (trailFrame id 'event'); collection steps card (ui/troves.js trovePrompt steps/done/at, #trove-prompt.steps); unequip (world.js unequip, cmds.js, inventory.js dblclick). Checks: regions 80, bags 68.
- 11:24  **1.103.0**: pictures and clips with feedback (game-server/uploads.mjs createUploads: ticket, handle POST /feedback/file, claim, sweep; server.mjs FEEDBACK_FILES, FEEDBACK_MAX_MB; shards.js feedbackTicket, uploadKey, files in the feedback line; ui/feedbackfiles.js shrinkImage, recordClip, uploadFile; renderer.shot(); main.js openFeedback with files, fbPaste, recPill; tools/playtest-report.mjs lists files; runbook: the folder and the rclone copy to Drive). Checks: uploads 29, test/feedback-files.py 15.
- 12:27  **1.103.1**: the Wishkin lifted once (renderer syncPets: y above the land, anchorLift, sprites lifted by hand; the same double lift out of eternalAura, wyrmOmen, the afterimage, the cask, snowballs, spirits, the cursed chest); the opening cancelled on the title (ui/opening.js cancel(), .op-note; main.js setMode); #mp and #transfer solid; the yard keeps its built map when the opening ends online; the rare banner a compact card at the top (style.css #banner.rare; main.js layoutOverlays stacks it with #trove-prompt).
- 13:37 1.104.0: lifesteal removed (gear made over); skill mends (hp, and mana for mages) in sim/mend.js; Oath/Pact drain fixed shares; enemy damage 1.5 -> 1.2, boss potion wait 30 -> 15 s; Mana Shield scales with the hero and takes at most 10% mana a blow; Traits slot and window; quest conditions as steps everywhere.
- 14:31 1.105.0: Tester tools (F8, offline): replay the opening as a preview, story jump and quest states, hero level/jobs/gear/gold/potions, snapshots; test heroes marked and refused by the server.
- 15:27 1.105.1: Inventory stats in groups, banded rows.
- 16:21 1.105.2: faded banners no longer eat clicks (moves lost); weapon taken off leaves the slot empty (no staff copies), skills wait for a weapon, empty hands.
- 18:36 1.106.0: 24 town NPC models and portraits; 51 painted icons (passives, Hyper Stats, Traits, borrowed).
- 14 Dec, overnight (level200 branch, not released): the Deep, Caelum and Lacuna placed on the climb 100 to 200 and tuned; knocked-out screen with revives; Votum map shows the endgame; Boss Hall models; conversion levels gear; subclass-characters proposal.
