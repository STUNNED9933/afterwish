// (2.69.0) Playing a CSS animation again from its start. The usual way (take the class off, ask the page for a width so that it notices, put it on again) lays the
// whole page out on the spot, once for every blow, combo count and key pressed: in a fight, a dozen times a second or more. Here they are gathered, and the page
// is laid out once for all of them, before the same picture is drawn.
const waiting = new Map();
let due = false;
function flush() {
  due = false;
  const all = [...waiting.values()]; waiting.clear();
  for (const [el, cls] of all) el.classList.remove(cls);
  if (all.length) void all[0][0].offsetWidth;
  for (const [el, cls] of all) el.classList.add(cls);
}
let n = 0;
const ids = new WeakMap();
/** Play `cls`'s animation on `el` from the start. */
export function replay(el, cls) {
  if (!el) return;
  if (!ids.has(el)) ids.set(el, ++n);
  waiting.set(`${ids.get(el)}|${cls}`, [el, cls]);
  if (!due) { due = true; queueMicrotask(flush); }
}
