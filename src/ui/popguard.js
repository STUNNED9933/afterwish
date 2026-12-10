/**
 * (1.73) Ko Ko, 10 December 2026: "the big pop ups should also be able to be dismissed only 1 second after to prevent
 * accidentally dismissing them". For its first second a big pop-up (the banner and the rare one, the catch card, the
 * wyrm's prompt, a boss's line, a story line, the augment picks) cannot be clicked away or picked: the click goes on to
 * the game under it, as if the pop-up were not there yet, and a pick key waits. After that it is dismissed as before.
 */
export const POP_GRACE_MS = 1000;

/** It has just come up (again): it is young for a second. */
export function popFresh(el, ms = POP_GRACE_MS) {
  if (!el) return;
  el._bornAt = performance.now();
  el.classList.add('pop-young');
  clearTimeout(el._youngT);
  el._youngT = setTimeout(() => el.classList.remove('pop-young'), ms);
}

/** Too soon to dismiss or pick it? */
export function popTooSoon(el, ms = POP_GRACE_MS) {
  return !!el && el._bornAt != null && performance.now() - el._bornAt < ms;
}
