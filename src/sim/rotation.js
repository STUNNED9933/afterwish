// (skills rework, 14 December 2026) Kits rebuilt on MapleStory's bossing rotation (docs/design/skills-rotation.md).
//
// Ko Ko: "Skill should have cooldowns like MapleStory. For example, while balancing shadowdancer you can refer to Khali
// from MapleStory." And: "balanced around having 1 good rotation ending with a ultimate attack with like 120 seconds
// cooldown ... The basic skills will be used as rotation as filler before the ultimate finisher."
//
// A rebuilt kit's every skill has its cooldown written here, and that is the cooldown it has (`realCd`: no share of
// it is taken off, as round 4's CD_BASE did for every other kit until it is rebuilt). What each skill deals is scaled
// with it (`mul`): a skill that comes back four times as seldom hits about four times as hard, and then the burst is
// given its share. The pieces:
//   filler  no cooldown to speak of: the key held, a throw every `cd` seconds (MapleStory's main attack)
//   shave   seconds each cast takes off another skill's cooldown (Khali's Arts take time off Void Rush)
//   hide    seconds untouchable as it goes (the escape: Desert Veil)
//   burstBuff  the 2-minute buff: `more` on every skill for `dur` seconds, and the keys in `reset` back at once (Oblivion)
//   mods    numbers the rebuilt kit changes in the subclass's own rules (a shadow standing longer)
//   role    a line for its tooltip: where it sits in the rotation

/** Khali's 2-minute burst, in Afterwish's words: every skill this much harder while it lasts. */
export const BURST = { dur: 30, more: 0.3 };

/**
 * The Shadowdancer, Khali-style. Old effective cooldowns (round 4: half the written one, the E 0.3 of it, the R whole)
 * against the new: Q 1.75 -> 0.55, E 1.8 -> 5, W(z) 1.5 -> 6, S(c) 4 -> 8, R(x) 2.5 -> 12, D(b1) 4.5 -> 14,
 * F(b2) 5.5 -> 10, Z(b3) 8 -> 60, A(w) 4.5 -> 30, X(en1) 7 -> 60, C(en2) 11 -> 120, T(r) 36 -> 120.
 */
const SD = 1.275; /* (14 Dec, evening: 1.42 brought into the band of the other eleven, 0.9 to 1.15 of the middle one) */ // the whole kit's scale, set on the bench (SECS=240, AVG=1, ENL=2) against the subclass before the rebuild
const SD_Q = 0.45, SD_R = 2.7; // the filler's share of what it dealt and the finisher's, before SD (the burst about half)
export const ROTATION = {
  shadowdancer: {
    q: { cd: 0.55, mul: SD_Q * SD, filler: true, shave: { e: 0.3 }, role: 'Filler: hold Q, a throw every 0.55 s; every throw takes 0.3 s off Nightstep.' },
    e: { cd: 5, role: 'Your dash, every 5 seconds (sooner while you throw), and it leaves a shadow.' },
    z: { cd: 6, mul: 4 * SD, role: 'A short skill: between throws, as it comes back.' },
    c: { cd: 8, mul: 2 * SD, role: 'A short skill: between throws, as it comes back.' }, // (2.10.0) no longer renamed Fang Sweep: Shadow Swap is the Rogue's S now
    x: { cd: 12, mul: 4.8 * SD, role: 'A short skill: between throws, as it comes back.' },
    b1: { cd: 14, mul: 2 * SD, role: 'A short skill: between throws, as it comes back.' },
    b2: { cd: 10, mul: 1.82 * SD, role: 'A short skill: between throws, as it comes back.' },
    b3: { cd: 20, mul: 2.5 * SD, role: 'Your payoff, every 20 seconds: with three shadows standing, call them all in.' }, // (2.42.0) was every minute
    w: { cd: 14, role: 'Every 14 seconds: a shadow where you want one, for 15 seconds.' },
    en1: { cd: 60, mul: 8.6 * SD, role: 'Every minute: set the puppet up before your burst.' },
    en2: { cd: 120, mul: 10.9 * SD, burstBuff: { ...BURST, reset: ['e'] }, role: `The burst, every 2 minutes: for ${BURST.dur} seconds every skill of yours deals ${Math.round(BURST.more * 100)}% more, and Nightstep is ready at once.` },
    r: { cd: 120, mul: SD_R * SD, qMult: (1.8 * SD_R) / SD_Q, /* its own throws of Q: the old 1.8 of Q, at the finisher's scale */ role: 'The finisher, every 2 minutes: end the burst on it.' },
  },
};

// ---- (14 December, evening) the other eleven, on the same 2-minute cycle -------------------------------------------
// Ko Ko: "keep going". Each kit keeps what it is (its main loop, its form); what changes is its pace. The pieces:
//   kept     the kit's own main loop (its filler, or the skill it is built on): its pace as it was (EFF). A Sharpshooter's Deadeye, a Ley Mage's Cataclysm, a Berserker's Whirlwind.
//   the rest each to its slot's place in the cycle (SLOT_CD: dash 5 s, short skills 6 to 14 s, A 30 s, Z and X 60 s),
//            its damage scaled by how much more seldom it comes (new / old pace);
//   C        the burst, every 2 minutes: 30 s of +30% with everything (the Shadowdancer's Eclipse Gate, Oblivion);
//   T        the ultimate, every 2 minutes, where the kit's T is one: a form opens the burst (it lasts 30 s, and
//            hits harder in it, `formDmg`), a finisher (Requiem, Hold the Line) ends it.
// EFF: each skill's pace before (abilityCooldown at level 200, every level learnt: /tmp/work/kitinfo.mjs).
// scale: everything the hero deals, set on the bench (SECS=240 AVG=1 ENL=2, level 200, Immortal +10) so the kit deals what it dealt before.
const SLOT_CD = { e: 5, z: 6, c: 8, b2: 10, x: 12, b1: 14, w: 30, b3: 60, en1: 60, en2: 120, r: 120 };
const SLOT_ROLE = {
  e: 'Your dash, every 5 seconds.', z: 'A short skill: between your main attacks, as it comes back.', c: 'A short skill: between your main attacks, as it comes back.',
  x: 'A short skill: between your main attacks, as it comes back.', b1: 'A short skill: between your main attacks, as it comes back.', b2: 'A short skill: between your main attacks, as it comes back.',
  w: 'Every 30 seconds.', b3: 'Every minute.', en1: 'Every minute: set it up before your burst.',
};
const BURST_ROLE = `The burst, every 2 minutes: for ${BURST.dur} seconds every skill of yours deals ${Math.round(BURST.more * 100)}% more.`;
/** A kit on the cycle. eff: the old paces; keep: its own main loop; r: 'form' | 'finisher' | null (T as it was). */
function cycle({ eff, keep = [], scale = 1, r = null, formDmg = 0, formTime = 0, cd = {}, mods = null, part = {} }) {
  const out = {};
  for (const [k, old] of Object.entries(eff)) {
    if (keep.includes(k)) { out[k] = { keep: true, ...(part[k] ? { mul: part[k] } : {}), role: 'Your main attack: as often as it comes back.' }; continue; }
    if (k === 'r' && !r) continue;
    const c = cd[k] ?? SLOT_CD[k];
    out[k] = { cd: c, mul: c / old, role: k === 'en2' ? BURST_ROLE : k === 'r' ? (r === 'form' ? 'Every 2 minutes: open your burst with it. It lasts 30 seconds.' : 'The finisher, every 2 minutes: end the burst on it.') : c !== SLOT_CD[k] && /^Every /.test(SLOT_ROLE[k] || '') ? `Every ${c} seconds.` : SLOT_ROLE[k] }; // (2.15.4) its own pace, said as it is
    if (part[k]) out[k].mul *= part[k]; // (2.17.1) a skill's own share of the kit, where the pace alone gave it too much (the Sharpshooter's Sky Lance)
    if (k === 'en2') out[k].burstBuff = { ...BURST };
    if (k === 'r') { out[k].opener = r === 'form'; if (r === 'form') out[k].mul = 1; }
  }
  out.mods = (m) => { m.cycleScale = (m.cycleScale || 1) * scale; if (formTime) m.formTime = (m.formTime || 0) + formTime; if (formDmg) m.formDmg = (m.formDmg || 0) + formDmg; if (mods) mods(m); };
  return out;
}
// (2.44.0) formDmg: tools/kitaudit.mjs with the T key never pressed. The Corsair dealt 28% MORE in a fight he never became the Ghost Captain in, the
// Sharpshooter 3% more without her dragon, the Phoenix and the Spirit of the Grove were worth 3 and 6%: an ultimate nobody needed. Each form is worth
// about a sixth of the fight or more now; the ledger is fitted again, so what a hero deals over a whole fight is what it was.
const SPEC_CYCLES = {
  berserker: cycle({ eff: { q: 1.4, e: 1.9, z: 1.1, x: 1.8, c: 4.3, w: 2.6, b1: 3.2, b2: 5, b3: 6.4, en1: 5, en2: 7.9 }, keep: ['q', 'w'], scale: 0.59 }),
  bulwark: cycle({ eff: { q: 1.4, e: 1.9, z: 1.1, x: 1.8, c: 4.3, w: 3.2, b1: 3.2, b2: 5, b3: 7.2, en1: 5, en2: 7.9, r: 28.6 }, keep: ['q'], r: 'finisher', scale: 1.388 }),
  // (2.15.4) Ko Ko: "sharpshooter's 'a' skill ... has too long cooldown": Steady Breath every 12 seconds (it was 30), its flare as much lighter
  // (2.17.1) Ko Ko, 9 December: bosses "must not die to one hit or within seconds"; 22 December: "do whatever you think
  // will bring the most fun but also not eat content too quickly". Sky Lance came back once in two minutes and carried
  // 62% of everything she dealt in three (measured: 41M of 67M in one cast, two seconds into the fight), so a boss
  // sized for two minutes of anyone else fell to her opening blow (Lacuna's twelve: ten of them in 2 to 8 seconds).
  // The Lance keeps two fifths of what the pace gave it (`part`), and the ledger is fitted again, so the rest of her kit
  // carries what the Lance gave up. Tried and measured on Lacuna's twelve (her fight against the middle of six classes):
  // 0.12 and 0.25 left her half again to twice as slow as the middle (her arrows are interrupted by dodging, which the
  // Lance had been hiding); at 0.4, with the 5th Job evened (fifth.js), she is a little quicker than the middle (56 to
  // 247 s where the middle is 99 to 206 s), no fight of hers is under 50 seconds, and the Lance is still her hardest hit.
  sharpshooter: cycle({ eff: { q: 2.1, e: 1.9, z: 1, x: 2, c: 3.6, w: 4.3, b1: 3.6, b2: 4.3, b3: 7.2, en1: 5, en2: 7.9 }, keep: ['q', 'r'], scale: 0.832, formDmg: 0.15, cd: { w: 12 }, part: { en2: 0.4 } }),
  windrunner: cycle({ eff: { q: 2.1, e: 1, z: 1, x: 2, c: 3.6, w: 2.9, b1: 4.3, b2: 4.6, b3: 7.2, en1: 5, en2: 7.9 }, keep: ['q'], scale: 0.524, part: { q: [8, 28], b1: 2.4, b2: 2.2 } }), // (2.37.0) his main attack was 1% of what he dealt, Slipstream 3%, Crosswind 5% (tools/kitaudit.mjs)
  assassin: cycle({ eff: { q: 5.4, e: 3.4, z: 1.1, x: 1.8, c: 2.9, w: 7.2, b1: 3.2, b2: 4.3, b3: 7.2, en1: 5, en2: 7.9, r: 21.7 }, keep: ['q'], r: 'finisher', scale: 1.34 }),
  pyromancer: cycle({ eff: { q: 1.1, e: 1.5, z: 1.1, x: 2, c: 4.3, w: 3.2, b1: 3.2, b2: 5, b3: 7.2, en1: 5, en2: 7.9, r: 28.6 }, keep: ['q'], r: 'form', formTime: 18, formDmg: 0.45, scale: 0.756 }),
  // (2.18.0) Absolute Cold, as the Sharpshooter's Sky Lance above: one cast was 38% of the first Granted's health (it
  // lands on a boss already Broken, in her own burst, with six Hoarfrost on it), and with the 5th Job beside it each of
  // the four fell in four to seven seconds. It keeps two fifths of what the pace gave it; the ledger is fitted again.
  frostbinder: cycle({ eff: { q: 1, e: 1.7, z: 1.1, x: 2, c: 4.3, w: 2, b1: 4.3, b2: 4.6, b3: 7.2, en1: 5, en2: 7.9, r: 25.7 }, keep: ['q'], r: 'form', formTime: 15, formDmg: 0.25, scale: 1.065, part: { en2: 0.4 } }),
  samurai: cycle({ eff: { q: 1, e: 1.5, z: 1.1, x: 1.8, c: 4.3, w: 2.1, b1: 3.2, b2: 4.3, b3: 7.2, en1: 4.3, en2: 7.9, r: 28.6 }, keep: ['q', 'w'], r: 'form', formTime: 18, scale: 1.203 }),
  grovekeeper: cycle({ eff: { q: 1, e: 1.7, z: 1, x: 2, c: 3.6, w: 3.3, b1: 5, b2: 4.6, b3: 7.2, en1: 5, en2: 7.9, r: 28.6 }, keep: ['q'], r: 'form', formTime: 18, formDmg: 0.45, scale: 0.842 }),
  leymage: cycle({ eff: { q: 1, e: 1.1, z: 1.1, x: 2, c: 4.3, w: 5.4, b1: 4.3, b2: 5, b3: 7.2, en1: 5, en2: 7.9 }, keep: ['q', 'r'], scale: 1.036, formDmg: 0.25 }),
  // (2.18.0) the Corsair's burst skill too: its three blows were 57% of the first Granted's health, and two of Lacuna's
  // bosses fell in four and eight seconds. A third of what the pace gave it; the ledger is fitted again.
  corsair: cycle({ eff: { q: 1, e: 1.3, z: 1.1, x: 1.8, c: 2.9, w: 3.8, b1: 3.2, b2: 4.6, b3: 7.2, en1: 5, en2: 7.9, r: 28.6 }, keep: ['q'], r: 'form', formTime: 18, formDmg: 1, scale: 0.462, part: { en2: 0.33 } }),
};
if (!(typeof process !== 'undefined' && process.env && process.env.NOCYCLE)) Object.assign(ROTATION, SPEC_CYCLES); // (NOCYCLE=1: the kits as they were, to compare on the bench)
export const ROTATION_SPECS = Object.keys(ROTATION);
export const isRotationSpec = (spec) => !!ROTATION[spec];

/**
 * (2.37.0) What each skill is worth. Ko Ko, 24 Dec: "I know that the current kits are far from perfect"; measured (tools/kitaudit.mjs), most
 * keys of most kits did nothing: a Grovekeeper's Q was 75% of all she dealt and six of her skills under 1% each, a Windrunner's main attack was 1%,
 * a Shadowdancer's ultimate 0.2%. So each skill's damage is set to give it its place (tools/sharefit.mjs TARGET; (2.54.0) Z, X and C about a sixth each of what is dealt on foot, and until then: a main attack about a quarter,
 * every short skill 6 or 7 in the hundred, the burst and the ultimate 9), at levels 60, 100 and 200, straight lines between; what the whole
 * kit deals is evened after, as ever, by the ledger. Written by `node tools/sharefit.mjs`, never by hand; test/kitshare.test.mjs measures again.
 */
export const SHARE_LEVELS = [60, 100, 200];
// @share-table
export const SHARE = {
  berserker: { q: [0.51, 0.668, 0.61], w: [0.197, 0.154, 0.1], e: [0.39, 0.559, 0.761], z: [2.49, 0.437, 0.751], x: [2.04, 0.819, 0.796], c: [6.79, 2.6, 3], b1: [3.64, 0.827, 1.97], b2: [1.42, 0.412, 0.639], b3: [4.18, 0.466, 0.967], en1: [1, 5.02, 13.5], en2: [1, 4.86, 3.39] },
  bulwark: { q: [0.206, 0.152, 0.154], w: [0.166, 0.1, 0.1], e: [0.326, 0.287, 0.309], z: [3.56, 5.17, 5.99], x: [3.73, 5.29, 5.78], c: [8.45, 13.4, 14.2], b1: [3.14, 4.31, 4.99], b2: [4.79, 7.33, 9.01], b3: [14.2, 6.8, 7.24], r: [4.74, 4.47, 7.05], en1: [1, 8.25, 9.41], en2: [1, 5.03, 3.99] },
  sharpshooter: { q: [9.71, 7.83, 8.48], w: [6.56, 6.25, 12.6], e: [60, 60, 60], z: [5.27, 1.25, 2.24], x: [10.9, 5.11, 8.18], c: [5.84, 0.734, 1.55], b1: [4.54, 1.87, 2.74], b2: [1.24, 0.279, 0.276], b3: [2.05, 0.164, 0.405], en1: [1, 0.147, 0.483], en2: [1, 0.349, 0.854], r: [3.12, 1.72, 0.342] },
  windrunner: { q: [0.268, 0.152, 0.179], w: [0.297, 0.1, 0.1], z: [2.41, 0.188, 0.454], x: [16, 0.798, 1.95], c: [4.22, 0.223, 0.54], b1: [1.68, 0.128, 0.299], b2: [1.72, 0.126, 0.292], b3: [12.9, 0.281, 0.766], en1: [1, 0.906, 1.69], en2: [1, 0.467, 0.556] },
  assassin: { q: [0.1, 0.172, 0.313], w: [1.93, 5, 4.73], z: [4.98, 8.94, 11], x: [5.72, 9.97, 16.3], c: [27, 57.3, 60], b1: [6, 11.7, 17.8], b2: [15.2, 29.3, 45.1], b3: [14.3, 7.86, 13.1], r: [1.46, 5.02, 3.78], en2: [1, 46.6, 32.4], en1: [1, 6.07, 1.76] },
  shadowdancer: { q: [2.49, 2.12, 3.63], z: [8.67, 2.8, 7.8], x: [33.5, 15.7, 46.5], c: [57.1, 28, 60], b1: [5.92, 0.812, 1.89], b2: [4.43, 2.15, 5.73], b3: [16.7, 3.5, 9.82], en1: [1, 3.94, 10.3], en2: [1, 10.1, 11.8] },
  pyromancer: { q: [1.51, 1.07, 0.984], w: [0.709, 0.608, 0.568], e: [0.352, 0.382, 0.396], z: [8.87, 2.86, 2.82], x: [2.81, 0.991, 0.813], c: [60, 22.8, 27.6], b1: [3.75, 1.45, 1.04], b2: [3.25, 0.995, 1.06], b3: [47.6, 8.34, 12.7], en1: [1, 0.476, 0.451] },
  frostbinder: { q: [0.608, 0.928, 1.06], w: [0.764, 1.07, 0.874], e: [0.609, 0.881, 1.44], z: [1.83, 1.35, 1.72], x: [0.524, 0.443, 0.574], c: [23.8, 22.8, 17.9], b1: [0.772, 0.591, 0.828], b2: [1.08, 0.811, 0.951], b3: [9.69, 2.16, 1.69], en1: [1, 1.08, 1.09] },
  samurai: { q: [0.168, 0.167, 0.105], w: [0.729, 0.517, 0.38], e: [0.27, 0.208, 0.171], z: [2.79, 11.4, 9.6], x: [2.52, 9.46, 9.01], c: [5.67, 22.9, 19.4], b1: [6.13, 41.7, 15.3], b2: [2.16, 6.92, 5.94], b3: [2, 4.69, 3.81], r: [21.1, 11.7, 23], en1: [1, 17.7, 41.5], en2: [1, 20.5, 3.04] },
  grovekeeper: { q: [0.1, 0.1, 0.1], z: [2.6, 3.15, 6.22], x: [10.6, 14.4, 28.2], c: [3.33, 3.46, 7.28], b1: [3.87, 4.25, 7.91], b3: [3.18, 2.16, 2.42], en1: [1, 0.81, 1.86], en2: [1, 3.53, 4.31] },
  leymage: { q: [3.06, 1.95, 2.61], z: [8.09, 7.51, 12.4], x: [3.24, 8.46, 8.63], c: [60, 51.4, 50.2], b1: [6.62, 20.3, 29.9], b2: [4.05, 5.54, 10.7], b3: [2.03, 0.657, 2.27], en2: [1, 1.45, 1.15] },
  corsair: { q: [0.19, 0.242, 0.241], e: [0.511, 0.989, 1.07], z: [3.29, 0.302, 0.356], x: [7.55, 0.944, 0.981], c: [13.2, 3.35, 4.26], b1: [2.9, 0.763, 1.01], b2: [4.88, 1.24, 1.6], en1: [1, 0.134, 0.174], en2: [1, 0.64, 0.486] },
};
// @share-end
const shareAt = (m, l) => (l <= 60 ? m[0] : l <= 100 ? m[0] + ((m[1] - m[0]) * (l - 60)) / 40 : l < 200 ? m[1] + ((m[2] - m[1]) * (l - 100)) / 100 : m[2]);

/** The kit, with a rebuilt subclass's cooldowns and damage written in (anyone else's, as it was). */
export function applyRotation(kit, spec) {
  const R = ROTATION[spec];
  if (!R) return kit;
  const out = Object.assign({}, kit);
  for (const [k, o] of Object.entries(R)) {
    if (k === 'mods' || !out[k]) continue;
    const def = out[k], mul = o.mul ?? 1, share = SHARE[spec] && SHARE[spec][k];
    const next = o.keep ? Object.assign({}, def) : Object.assign({}, def, { cd: o.cd, realCd: true }); // (keep: its own pace, as it was)
    // (2.37.0) a share may grow with the hero: [at level 60, at level 200] (the skills beside a main attack grow faster than it does)
    if (Array.isArray(mul) && typeof def.dmg === 'function') { const d = def.dmg, [m0, m1] = mul; next.dmg = (s, lvl) => d(s, lvl) * (m0 + (m1 - m0) * Math.max(0, Math.min(1, ((lvl || 0) - 60) / 140))); }
    else if (mul !== 1 && typeof def.dmg === 'function') { const d = def.dmg; next.dmg = (s, lvl) => d(s, lvl) * mul; }
    if (share && typeof next.dmg === 'function') { const d = next.dmg; next.dmg = (s, lvl) => d(s, lvl) * shareAt(share, lvl || 0); }
    for (const key of ['filler', 'shave', 'hide', 'burstBuff', 'qMult', 'name', 'opener']) if (o[key] != null) next[key === 'hide' ? 'castHide' : key] = o[key];
    if (o.role) next.desc = `${def.desc || ''} ${o.role}`.trim();
    next.role = o.role || null;
    out[k] = next;
  }
  return out;
}
/** The rebuilt kit's own numbers in the subclass's rules. */
export function rotationMods(spec, m, level = 200) {
  const R = ROTATION[spec];
  if (R && R.mods) R.mods(m);
  if (R) m.cycleScale = (m.cycleScale || 1) * cycleFit(spec, level);
}
/**
 * (14 December, evening) Ko Ko: "there is still major gaps between top and bottom subclasses". Each subclass's damage,
 * level by level, brought to the middle one's (four minutes against a boss, an average player, test/bench-dps.mjs
 * SECS=240 AVG=1, the expected hero's gear at each level): a share at 40, 75, 100, 150 and 200, straight lines between.
 * Fitted by /tmp/work/spreadfit.py; checked by test/rotation.test.mjs (every subclass within the band).
 */
export const CYCLE_FIT_LEVELS = [40, 75, 100, 150, 200];
export const CYCLE_FIT = {
  berserker: [0.867, 1.017, 1.033, 0.916, 0.975], bulwark: [0.604, 0.783, 1.041, 0.991, 1.115], sharpshooter: [1.035, 0.993, 1.007, 1.088, 1.008], windrunner: [1.048, 0.981, 0.906, 1.004, 0.94],
  assassin: [0.989, 1.043, 1.142, 1.059, 1.057], shadowdancer: [1.121, 1.279, 0.909, 0.906, 0.932], pyromancer: [0.796, 0.859, 0.974, 1.095, 1.15], frostbinder: [1.115, 1.001, 0.869, 0.941, 0.696],
  samurai: [0.898, 1.031, 1.17, 0.992, 0.804], grovekeeper: [1.027, 0.981, 1.218, 1.059, 0.973], leymage: [0.679, 0.749, 0.966, 1.079, 1.151], corsair: [2.909, 4.506, 1.007, 0.929, 0.99],
};
export function cycleFit(spec, level) {
  const F = CYCLE_FIT[spec], L = CYCLE_FIT_LEVELS;
  if (!F) return 1;
  if (level <= L[0]) return F[0];
  for (let i = 1; i < L.length; i++) if (level <= L[i]) return F[i - 1] + ((F[i] - F[i - 1]) * (level - L[i - 1])) / (L[i] - L[i - 1]);
  return F[F.length - 1];
}
/** A skill this long or longer is never skipped by the cooldown-reset chance (its place in the rotation is fixed). */
export const RESET_NEVER = 60;

/**
 * Should a bot (the bench, the farm bot) hold this key for now, to play the cycle as it is meant? The ultimate waits for
 * the burst: a form opens it (pressed once the burst is on), a finisher ends it (in its last 15 seconds).
 */
export function rotHold(w, k) {
  const p = w.player, r = w.kit.r, c = w.kit.en2;
  if (k !== 'r' || !r || !r.realCd || !c || !c.burstBuff || !w.abilityUnlocked('en2')) return false;
  if (r.opener) return !(p.burstT > w.time);
  return !(p.burstT > w.time && p.burstT - w.time <= 15);
}

// (2.15.4) Q comes back at a swing's pace for every hero (0.35 s at most), as it was in the Test Realm
export const Q_FREE = 0.35;
