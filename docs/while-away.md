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
  Next: archer and rogue from new; then levels 30, 60, 100, 160, 200; out of order; online and in a party.
