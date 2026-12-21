// (gear rework) Each ask times the new expected hero's Combat Power over the old one's at the boss's level (/tmp/work/gearcal2;
// from 100 levels200.js heroCp over the old line), as the hero hits as hard as before; the Herald and the Asker also by
// their places' lower health (endgame.js TIERS II and III). Running test/boss-cp.mjs --write again would undo it. (1.26.2) The Combat Power each quest boss asks for (written by test/boss-cp.mjs: don't edit by hand, run it again).
// Enough to beat the boss in about 60 s of standing and hitting, by a fit of damage per second against Combat Power
// over a ladder of heroes, from level 40 in Common gear to level 30 Eternals. One number, or one for each world tier I to V.
// (2.17.0) Lacuna's bosses and the Granted asked again for the new order (Lacuna 176 to 200, then Caelum at 200): 0.6 of
// the hero expected at each boss's level (levels200.js heroCp), the Granted by CAELUM_STEP. They were 2.7M to 15M (Lacuna, at
// 200 with Eternals by Act IV) and 1.6M to 2.8M (Caelum, at 184 to 199).
export const BOSS_CP = { "warden": 7600, "gardener": 37000, "unmade": 59000, "again": 59000, "court": 13000, "starwell": 24000, "deep2": 800000, "deep3": 890000, "deep4": 1100000, "deep5": 1200000, "deep6q": 1400000, "sky1": 2700000, "sky2": 3000000, "sky3": 3400000, "sky4": 3800000, "l_vesper": 1400000, "l_cairn": 1500000, "l_letter": 1600000, "l_beyond1": 1600000, "l_beyond2": 2000000, "l_beyond3": 2700000, "sm_light": 160000, "aw_first": 170000, "vm_name": 170000, "ir_eater": 330000, "ml_other": 330000, "gr_aurel": 320000, "hc_warden": 660000, "bf_want": 620000, "l2_seneschal": 1700000, "l2_regent": 1900000, "l3_clockless": 2100000, "l3_maelis": 2200000, "l4_first": 2600000, "l4_kept": 2700000 };
