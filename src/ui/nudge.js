// (2.6.9) Nudges: a glowing border on the thing to click, and one short line beside it. Ko Ko, 19 Dec 2026: "please make
// the game fun and help new players get stronger more with more pop up tutorial (like the glowing borders around where to
// click etc)". A nudge never stops the game (unlike a tutorial's spotlight): it glows until the thing is done, the player
// clicks it, or closes the line. main.js decides when (nudgeTick); this draws one at a time.

let cur = null; // { id, el, bubble, onDone }

function place(bubble, el) {
  const r = el.getBoundingClientRect();
  const bw = bubble.offsetWidth || 220, bh = bubble.offsetHeight || 40;
  // above the target if there is room, else below; kept on the screen
  let top = r.top - bh - 12, arrow = 'down';
  if (top < 8) { top = r.bottom + 12; arrow = 'up'; }
  let left = r.left + r.width / 2 - bw / 2;
  left = Math.max(8, Math.min(window.innerWidth - bw - 8, left));
  // (2.61.1) beside the potions, never on them: they are what a fight is looking for
  for (const s of document.querySelectorAll('.slot[data-slot="potion"], .slot[data-slot="manaPotion"], .slot[data-slot="mana"]')) {
    if (s === el || !s.offsetParent) continue;
    const q = s.getBoundingClientRect();
    if (left < q.right && left + bw > q.left && top < q.bottom && top + bh > q.top && q.right + 6 < r.left + r.width / 2 - 12) left = q.right + 6;
  }
  // (2.61.1) over the gold and shards, not on them
  const g = arrow === 'down' && document.getElementById('purse'), q = g && g.offsetParent ? g.getBoundingClientRect() : null;
  if (q && q.width && left < q.right && left + bw > q.left && top < q.bottom && top + bh > q.top) top = Math.max(8, q.top - bh - 6);
  bubble.style.left = `${Math.round(left)}px`;
  bubble.style.top = `${Math.round(top)}px`;
  bubble.dataset.arrow = arrow;
  bubble.style.setProperty('--ax', `${Math.round(r.left + r.width / 2 - left)}px`);
}

/** Show a nudge on `el` (an element), unless the same one is up. `text` is plain words (a <kbd> or <b> is fine). */
export function nudge(id, el, text, onDone) {
  if (!el || !el.isConnected) return false;
  if (cur && cur.id === id && cur.el === el) { place(cur.bubble, el); return true; }
  clearNudge();
  el.classList.add('nudge-glow');
  const bubble = document.createElement('div');
  bubble.className = 'nudge-bubble';
  bubble.dataset.id = id;
  bubble.setAttribute('role', 'status');
  bubble.innerHTML = `<span>${text}</span><button type="button" class="nudge-x" aria-label="Close">×</button>`;
  document.body.appendChild(bubble);
  place(bubble, el);
  const done = () => { if (cur && cur.el === el) { const f = cur.onDone; clearNudge(); if (f) f('clicked'); } };
  el.addEventListener('click', done, { once: true, capture: true });
  bubble.querySelector('.nudge-x').addEventListener('click', (e) => { e.stopPropagation(); const f = cur && cur.onDone; clearNudge(); if (f) f('closed'); });
  cur = { id, el, bubble, onDone, done };
  return true;
}

/** Take the current nudge down (its thing was done, or the moment passed). */
export function clearNudge(id = null) {
  if (!cur || (id && cur.id !== id)) return;
  cur.el.classList.remove('nudge-glow');
  cur.el.removeEventListener('click', cur.done, { capture: true });
  cur.bubble.remove();
  cur = null;
}

export const nudgeShowing = () => (cur ? cur.id : null);
/** Keep the line by its target as things move (a window opening, the screen resized). */
export function nudgeFollow() {
  if (!cur) return;
  if (!cur.el.isConnected || !cur.el.offsetParent) { clearNudge(); return; }
  place(cur.bubble, cur.el);
}
