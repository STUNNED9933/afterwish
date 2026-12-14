/*
 * (skills rework, 14 December 2026) The skill page by job (sim/skilltree.js): every skill learnt with points, from 0.
 * The checks written before it build heroes at a level and cast their skills at once, as a hero of that level could;
 * importing this file keeps them on the old way (every skill open by its level, ranks as the save says), so they still
 * check what they were written to check. test/skilltree.test.mjs checks the tree itself; the game, its server and the
 * benches are always on the tree. The game never imports this.
 */
globalThis.__afterwishLegacySkills = true;
