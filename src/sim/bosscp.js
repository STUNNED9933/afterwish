// (1.26.2) The Combat Power each quest boss asks for (written by test/boss-cp.mjs: don't edit by hand, run it again).
// Enough to beat the boss in about 60 s of standing and hitting, by a fit of damage per second against Combat Power
// over a ladder of heroes, from level 40 in Common gear to level 30 Eternals. One number, or one for each world tier I to V.
export const BOSS_CP = { "warden": 6300, "gardener": 33000, "unmade": 71000, "again": 71000, "court": 23000, "starwell": 52000, "deep2": 370000, "deep3": 610000, "deep4": 1000000, "deep5": 1400000, "deep6q": 2500000, "sky1": 6000000, "sky2": 6900000, "sky3": 7800000, "sky4": 9400000, "l_vesper": 220000, "l_cairn": 82000, "l_letter": 290000, "l_beyond1": 370000, "l_beyond2": 510000, "l_beyond3": 690000, "l2_seneschal": 440000, "l2_regent": 620000, "l3_clockless": 530000, "l3_maelis": 840000, "l4_first": 670000, "l4_kept": 980000 };
export const BOSS_CP_TTK = 60;
