// (1.26.2) The Combat Power each quest boss asks for (written by test/boss-cp.mjs: don't edit by hand, run it again).
// Enough to beat the boss in about 60 s of standing and hitting, by a fit of damage per second against Combat Power
// over a ladder of heroes, from level 40 in Common gear to level 30 Eternals. One number, or one for each world tier I to V.
export const BOSS_CP = { "warden": 6700, "gardener": 24000, "unmade": 53000, "again": 53000, "court": 18000, "starwell": 39000, "deep2": 72000, "deep3": 200000, "deep4": 350000, "deep5": 480000, "deep6q": 840000, "sky1": 4000000, "sky2": 5100000, "sky3": 6200000, "sky4": 8500000, "l_vesper": 61000, "l_cairn": 52000, "l_letter": 66000, "l_beyond1": 72000, "l_beyond2": 160000, "l_beyond3": 240000, "l2_seneschal": 120000, "l2_regent": 210000, "l3_clockless": 170000, "l3_maelis": 290000, "l4_first": 230000, "l4_kept": 340000 };
export const BOSS_CP_TTK = 60;
