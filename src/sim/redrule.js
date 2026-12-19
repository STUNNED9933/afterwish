/**
 * (2.6.7) Red (cannot be parried) is for bosses. Ko Ko, 19 Dec 2026: "light mobs should not have red attacks, only bosses
 * should keep their red attacks, and maybe some large heavy mobs with slow attacks (makes it easier to finish quests)".
 * Kept red: a boss (its own, a field boss or elder, a wild wyrm, the final one), and a heavy, tough enemy's slow blows
 * (wound up 1.2 s or more, 250 health or more: golems, cairns, the Breach captain). Every other red blow is parryable,
 * the same blow otherwise (a copy, made once). The data in defs.js is unchanged.
 */
export const RED_KEPT = { windup: 1.2, hp: 250 };
export function redKept(e, atk) {
  const d = e.def || {};
  if (atk.keepRed || d.boss || d.ai === 'boss' || d.final || d.wyrm || e.field || e.wyrmId) return true; // keepRed: the opening's lesson in red
  return !!d.heavy && (d.hp || 0) >= RED_KEPT.hp && (atk.windup || 0) >= RED_KEPT.windup;
}
const SOFT = new WeakMap();
export function softAtk(atk) {
  let s = SOFT.get(atk);
  if (!s) { s = Object.assign({}, atk, { parryable: true, softened: true }); SOFT.set(atk, s); }
  return s;
}
