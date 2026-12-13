// (1.26.2) The Combat Power each quest boss asks for (written by test/boss-cp.mjs: don't edit by hand, run it again).
// Enough to beat the boss in about 60 s of standing and hitting, by a fit of damage per second against Combat Power
// over a ladder of heroes, from level 40 in Common gear to level 30 Eternals. One number, or one for each world tier I to V.
export const BOSS_CP = { "warden": 6300, "gardener": 33000, "unmade": 71000, "again": 71000, "court": 23000, "starwell": 52000, "deep2": 74000, "deep3": 110000, "deep4": 290000, "deep5": 480000, "deep6q": 760000, "sky1": 1100000, "sky2": 1500000, "sky3": 1900000, "sky4": 2700000, "l_vesper": 4200000, "l_cairn": 3400000, "l_letter": 4100000, "l_beyond1": 4700000, "l_beyond2": 6800000, "l_beyond3": 10000000, "l2_seneschal": 5300000, "l2_regent": 6100000, "l3_clockless": 7600000, "l3_maelis": 8000000, "l4_first": 9700000, "l4_kept": 10000000 };
export const BOSS_CP_TTK = 60;
