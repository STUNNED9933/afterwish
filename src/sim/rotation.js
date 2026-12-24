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
    e: { cd: 5, role: 'Your dash, every 5 seconds (sooner while you throw).' },
    z: { cd: 6, mul: 4 * SD, role: 'A short skill: between throws, as it comes back.' },
    c: { cd: 8, mul: 2 * SD, role: 'A short skill: between throws, as it comes back.' }, // (2.10.0) no longer renamed Fang Sweep: Shadow Swap is the Rogue's S now
    x: { cd: 12, mul: 4.8 * SD, role: 'A short skill: between throws, as it comes back.' },
    b1: { cd: 14, mul: 2 * SD, role: 'A short skill: between throws, as it comes back.' },
    b2: { cd: 10, mul: 1.82 * SD, role: 'A short skill: between throws, as it comes back.' },
    b3: { cd: 60, mul: 7.5 * SD, hide: 3, role: 'Your escape: for 3 seconds as you trade places nothing can touch you.' },
    w: { cd: 30, role: 'Every 30 seconds: your shadow stands 25 seconds now, throwing with you.' },
    en1: { cd: 60, mul: 8.6 * SD, role: 'Every minute: set the puppet up before your burst.' },
    en2: { cd: 120, mul: 10.9 * SD, burstBuff: { ...BURST, reset: ['e'] }, role: `The burst, every 2 minutes: for ${BURST.dur} seconds every skill of yours deals ${Math.round(BURST.more * 100)}% more, and Nightstep is ready at once.` },
    r: { cd: 120, mul: SD_R * SD, qMult: (1.8 * SD_R) / SD_Q, /* its own throws of Q: the old 1.8 of Q, at the finisher's scale */ role: 'The finisher, every 2 minutes: end the burst on it.' },
    mods: (m) => { m.shadowDur = Math.max(m.shadowDur || 0, 25); },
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
  sharpshooter: cycle({ eff: { q: 2.1, e: 1.9, z: 1, x: 2, c: 3.6, w: 4.3, b1: 3.6, b2: 4.3, b3: 7.2, en1: 5, en2: 7.9 }, keep: ['q', 'r'], scale: 0.832, cd: { w: 12 }, part: { en2: 0.4 } }),
  windrunner: cycle({ eff: { q: 2.1, e: 1, z: 1, x: 2, c: 3.6, w: 2.9, b1: 4.3, b2: 4.6, b3: 7.2, en1: 5, en2: 7.9 }, keep: ['q'], scale: 0.524, part: { q: [8, 28], b1: 2.4, b2: 2.2 } }), // (2.37.0) his main attack was 1% of what he dealt, Slipstream 3%, Crosswind 5% (tools/kitaudit.mjs)
  assassin: cycle({ eff: { q: 5.4, e: 3.4, z: 1.1, x: 1.8, c: 2.9, w: 7.2, b1: 3.2, b2: 4.3, b3: 7.2, en1: 5, en2: 7.9, r: 21.7 }, keep: ['q'], r: 'finisher', scale: 1.34 }),
  pyromancer: cycle({ eff: { q: 1.1, e: 1.5, z: 1.1, x: 2, c: 4.3, w: 3.2, b1: 3.2, b2: 5, b3: 7.2, en1: 5, en2: 7.9, r: 28.6 }, keep: ['q'], r: 'form', formTime: 18, scale: 0.756 }),
  // (2.18.0) Absolute Cold, as the Sharpshooter's Sky Lance above: one cast was 38% of the first Granted's health (it
  // lands on a boss already Broken, in her own burst, with six Hoarfrost on it), and with the 5th Job beside it each of
  // the four fell in four to seven seconds. It keeps two fifths of what the pace gave it; the ledger is fitted again.
  frostbinder: cycle({ eff: { q: 1, e: 1.7, z: 1.1, x: 2, c: 4.3, w: 2, b1: 4.3, b2: 4.6, b3: 7.2, en1: 5, en2: 7.9, r: 25.7 }, keep: ['q'], r: 'form', formTime: 15, scale: 1.065, part: { en2: 0.4 } }),
  samurai: cycle({ eff: { q: 1, e: 1.5, z: 1.1, x: 1.8, c: 4.3, w: 2.1, b1: 3.2, b2: 4.3, b3: 7.2, en1: 4.3, en2: 7.9, r: 28.6 }, keep: ['q', 'w'], r: 'form', formTime: 18, scale: 1.203 }),
  grovekeeper: cycle({ eff: { q: 1, e: 1.7, z: 1, x: 2, c: 3.6, w: 3.3, b1: 5, b2: 4.6, b3: 7.2, en1: 5, en2: 7.9, r: 28.6 }, keep: ['q'], r: 'form', formTime: 18, scale: 0.842 }),
  leymage: cycle({ eff: { q: 1, e: 1.1, z: 1.1, x: 2, c: 4.3, w: 5.4, b1: 4.3, b2: 5, b3: 7.2, en1: 5, en2: 7.9 }, keep: ['q', 'r'], scale: 1.036 }),
  // (2.18.0) the Corsair's burst skill too: its three blows were 57% of the first Granted's health, and two of Lacuna's
  // bosses fell in four and eight seconds. A third of what the pace gave it; the ledger is fitted again.
  corsair: cycle({ eff: { q: 1, e: 1.3, z: 1.1, x: 1.8, c: 2.9, w: 3.8, b1: 3.2, b2: 4.6, b3: 7.2, en1: 5, en2: 7.9, r: 28.6 }, keep: ['q'], r: 'form', formTime: 18, scale: 0.462, part: { en2: 0.33 } }),
};
if (!(typeof process !== 'undefined' && process.env && process.env.NOCYCLE)) Object.assign(ROTATION, SPEC_CYCLES); // (NOCYCLE=1: the kits as they were, to compare on the bench)
export const ROTATION_SPECS = Object.keys(ROTATION);
export const isRotationSpec = (spec) => !!ROTATION[spec];

/** The kit, with a rebuilt subclass's cooldowns and damage written in (anyone else's, as it was). */
export function applyRotation(kit, spec) {
  const R = ROTATION[spec];
  if (!R) return kit;
  const out = Object.assign({}, kit);
  for (const [k, o] of Object.entries(R)) {
    if (k === 'mods' || !out[k]) continue;
    const def = out[k], mul = o.mul ?? 1;
    const next = o.keep ? Object.assign({}, def) : Object.assign({}, def, { cd: o.cd, realCd: true }); // (keep: its own pace, as it was)
    // (2.37.0) a share may grow with the hero: [at level 60, at level 200] (the skills beside a main attack grow faster than it does)
    if (Array.isArray(mul) && typeof def.dmg === 'function') { const d = def.dmg, [m0, m1] = mul; next.dmg = (s, lvl) => d(s, lvl) * (m0 + (m1 - m0) * Math.max(0, Math.min(1, ((lvl || 0) - 60) / 140))); }
    else if (mul !== 1 && typeof def.dmg === 'function') { const d = def.dmg; next.dmg = (s, lvl) => d(s, lvl) * mul; }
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
