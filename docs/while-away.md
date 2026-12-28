# What Claude does while Ko Ko is away

The list itself is his to edit: https://claude.ai/artifact/K5ZMMqqvDqPDik3Jv6pSWk ("Afterwish: what Claude does while you're away", 28 December 2026).
His own requests first. Then: 1 play it as a player (most important), 2 readable UI, 3 quest and boss rewards, 4 dialogue (emotion, narrative),
5 behind the scenes, 6 feel and balance. Release what is fixed, note below where the round stopped, start again.

## Rounds

- Round 1 (28 December 2026), begun 08:00 with 2.78.0. A bot now plays from the first minute with mouse and keys (`tools/playtest/newplayer.py`: `--cls`, `--level`, `--minutes`; an hour of the game in
  ten to twenty minutes). Played so far: warrior to level 28, mage to level 19, from a new hero. Found and fixed: the twelve teachers' "undefined"; the path quests' "undefined"; six skill points asked for before a
  First Job to spend them in; the quest list's last card cut in half; the job lesson saying Done before the test; a lesson's card on the skills it was about; F saying goodbye to an instructor; Go standing beside the
  anvil for two minutes; "Stop walking" on an open window's words. Every window at 1280x720, levels 6, 72 and 210: clean (`tools/playtest/windows.py`).
  Feel and balance: who falls in boss rooms (every subclass, every room, twice): Sharpshooter, Corsair and Shadowdancer raised (sim/closecall.js, forms.js DRAGON_GUARD). Next there: Samurai (1.33 falls a fight) and Bulwark (1.02).
  Then archer 1 to 34, rogue 30 to 39, and the higher levels (60, 100, 160, 200): fixed in 2.78.1 (the walk to a board, Go leading out of a finished Spirit Realm run, "Tutorial ready" cards over a fight, nothing
  said to somebody at level 200, and more). Windows at 1024x640 and 1920x1080: clean. Someone with no patience (`tools/playtest/monkey.py`, random keys and clicks; half an hour of the game each): rogue 40,
  frostbinder 100, warrior 12, sharpshooter 200: clean, after the emote wheel stopped staying open under another window (2.78.2). Two of them online, on a server of our own, with accounts
  (`tools/playtest/monkey_online.py`: in a party, trading, reloading in the middle of anything; nothing lost, nothing in two hands): clean. Every command with every wrong thing in it (`test/hostile.test.mjs`).
  Rogue 1 to 34: the Ember Road's gear never claimed (2.78.2: said, and first on the knocked-out card).
  Next: out of order; a slow connection; then readable UI.
- 28 December 2026, evening: 2.79.0 live (the Sharpshooter's dragon as a companion, `sim/dragonkit.js`; friends see signature skills). Films made after it: her new one and the Mender's three (`assets/art/clip_*.mp4`), for the next release. Next: the Mender's collection pictures (when he is asleep), her S skills with two heroes, trainer portraits, opening chapter; then round 1 where it stopped (out of order, slow connection, readable UI).
- 29 December 2026, before dawn: the ten paths Ko Ko had not gone through, gone through (2.82.0 to 2.84.0, `docs/design/berserker-and-bosses.md`). Found while measuring: on the bench all twelve deal the same (ledger 100%), but in played boss fights (`tools/bossttk.mjs`, an average player) the three archers take about half as long again as the mages (3.4 min against 2.2 at levels 100 to 175; 7.3 against 5.5 on the Hollow Crown), and did before this too. Next: why (what of theirs a moving boss and a dodging player lose), and even it out by what they do, not only by a number. Then repaint the new keys (`tools/art/kits.js`, needs ComfyUI open on his PC).
  Looked into (kept for the next release): the Sharpshooter and the Windrunner had the weakest opening of anybody (11 to 19% of a boss's health in their first 20 s, others 23 to 39%): their X, C and Z carry more now and the rest less, bench even as before; played, 207 s to 194 and 210 to 178 over sixteen fights (Ley Mage 131, Assassin 130). The rest is not the burst: on the bench over 125 s they deal as much as anybody at level 115. Something a dance or a dodge takes from archers alone (draws and channels cut by a step? Barrage, Deadeye, Long Draw): count their damage a source at a time, bench against fight (`/tools/bossttk.mjs` fight(), hitEnemy wrapped).
