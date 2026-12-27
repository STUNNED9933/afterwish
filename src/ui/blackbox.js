// (2.74.0) What the game was doing when it closed by itself. Ko Ko, 27 Dec 2026: "my game often crashes the web browser occasionally, especially during loading".
// A page that is killed cannot say so. So while it runs it leaves a note in this browser every few seconds (and each time a loading screen goes up or comes down): where it was, how long it had been open,
// the graphics level and what the graphics card was holding. Leaving in any ordinary way marks the note as closed. A note that was never closed is a crash, and the next start says so, once,
// with what is known and a way to send it. Nothing is sent by itself. Also here: the graphics card letting go of the page (a lost context), which used to leave a still picture and no word.
const KEY = 'aw-box';
const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { return null; } };
const write = (o) => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch { /* a full or private browser: no note */ } };

/** Was the last visit cut off? The note it left, or null. `now`: ms; a note older than two days, or a tab the browser itself put to sleep, is not counted. */
export function lastCrash(note, now, discarded = false) {
  if (!note || note.closed || discarded || !note.at || now - note.at > 2 * 864e5) return null;
  if (!(note.up > 5)) return null; // (gone in the first seconds: a reload, most likely)
  return note;
}
/** What to call it, and what it points at. */
export function crashWords(n) {
  const mb = (n.tex || 0) + (n.geo || 0), where = n.place ? ` in ${n.place}` : '';
  const when = n.lost ? 'when the graphics card stopped answering' : n.loading ? `while loading${n.place ? ` ${n.place}` : ''}` : n.mode === 'title' ? 'on the title page' : `while playing${where}`;
  return { when, line: `closed ${when} · ${n.v || '?'} · ${n.gpu || '?'} · graphics ${n.gfx || '?'} · ${n.size || '?'} · open ${Math.round(n.up / 60)} min · maps ${n.maps || 0} · pictures ${n.pics || 0} models ${n.meshes || 0} shaders ${n.progs || 0}${mb ? ` · about ${mb} MB` : ''}${n.heap ? ` · memory ${n.heap} MB` : ''}${n.lost ? ' · context lost' : ''}` };
}
/** (2.77.0) Is the page that left this note still open, in another tab? Each page holds a lock of its own name for as long as it lives; the browser lets go of it however the page ends. Ko Ko's own machine said
 * "The game closed by itself" about a tab that was open beside it. */
export async function stillOpen(note, locks = typeof navigator !== 'undefined' && navigator.locks) {
  if (!note || !note.id || !locks || !locks.query) return false;
  try { return ((await locks.query()).held || []).some((l) => l.name === 'aw-page-' + note.id); } catch { return false; }
}
export function makeBlackbox({ facts, clock = () => Date.now() }) {
  const note = read(), crash = lastCrash(note, clock(), typeof document !== 'undefined' && document.wasDiscarded), born = clock(), id = born.toString(36) + Math.random().toString(36).slice(2, 7); let extra = {}, at = 0;
  try { if (typeof navigator !== 'undefined' && navigator.locks) navigator.locks.request('aw-page-' + id, () => new Promise(() => {})).catch(() => {}); } catch { /* an older browser: no lock, no harm */ }
  const put = (more) => { extra = { ...extra, ...more }; write({ ...facts(), ...extra, id, at: clock(), up: Math.round((clock() - born) / 1000), closed: false }); at = clock(); };
  put({});
  const close = () => write({ ...(read() || {}), closed: true });
  if (typeof window !== 'undefined') { window.addEventListener('pagehide', close); window.addEventListener('beforeunload', close); window.addEventListener('pageshow', (e) => { if (e.persisted) put({}); }); }
  return { crash, tick: () => { if (clock() - at > 5000) put({}); }, mark: put, close };
}
