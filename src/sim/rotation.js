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
const SD = 1.42; // the whole kit's scale, set on the bench (SECS=240, AVG=1, ENL=2) against the subclass before the rebuild
const SD_Q = 0.45, SD_R = 2.7; // the filler's share of what it dealt and the finisher's, before SD (the burst about half)
export const ROTATION = {
  shadowdancer: {
    q: { cd: 0.55, mul: SD_Q * SD, filler: true, shave: { e: 0.3 }, role: 'Filler: hold Q. No cooldown to speak of (a throw every 0.55 s), and every throw takes 0.3 s off Nightstep.' },
    e: { cd: 5, role: 'Your dash, every 5 seconds (sooner while you throw).' },
    z: { cd: 6, mul: 4 * SD, role: 'A short skill: between throws, as it comes back.' },
    c: { cd: 8, mul: 2 * SD, name: 'Fang Sweep', role: 'A short skill: between throws, as it comes back.' },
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
    const next = Object.assign({}, def, { cd: o.cd, realCd: true });
    if (mul !== 1 && typeof def.dmg === 'function') { const d = def.dmg; next.dmg = (s, lvl) => d(s, lvl) * mul; }
    for (const key of ['filler', 'shave', 'hide', 'burstBuff', 'qMult', 'name']) if (o[key] != null) next[key === 'hide' ? 'castHide' : key] = o[key];
    if (o.role) next.desc = `${def.desc || ''} ${o.role}`.trim();
    next.role = o.role || null;
    out[k] = next;
  }
  return out;
}
/** The rebuilt kit's own numbers in the subclass's rules. */
export function rotationMods(spec, m) {
  const R = ROTATION[spec];
  if (R && R.mods) R.mods(m);
}
/** A skill this long or longer is never skipped by the cooldown-reset chance (its place in the rotation is fixed). */
export const RESET_NEVER = 60;
