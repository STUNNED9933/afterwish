// (2.121.0) The watch's board by Haven's gate (sim/nightwatch.js): where they stand tonight, what is different about it, what it pays, and how many nights you have stood with them.
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const svg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const ICON = {
  many: svg('<circle cx="7" cy="8" r="2.4"/><circle cx="17" cy="8" r="2.4"/><circle cx="12" cy="6" r="2.4"/><path d="M3 18c0-3 1.800-5 4-5s4 2 4 5M13 18c0-3 1.800-5 4-5s4 2 4 5M8.500 14c.5-2 1.800-3.400 3.500-3.400s3 1.400 3.500 3.400"/>'),
  heavy: svg('<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z"/><path d="M12 7v9M8.500 11h7"/>'), quick: svg('<path d="M4 8h9M2 12h9M5 16h7"/><path d="M14 6l6 6-6 6"/>'),
  proud: svg('<path d="M12 3l2.600 5.600 6 .7-4.500 4.100 1.300 6L12 16.400 6.600 19.400l1.300-6L3.400 9.300l6-.7z"/>'), plain: svg('<path d="M18 15.500A7.500 7.500 0 1 1 10.500 5a6 6 0 0 0 7.500 10.500z"/>'),
};
const NED = ["Ned is in his father's old coat.", 'Ned has a proper breastplate now, and he keeps knocking on it.', "Ned has new armour. Captain Oda says he's earned it.", 'Ned looks like somebody you would follow.'];
/** T: World.watchBoard() (null before the first battle is won). */
export function watchHtml(T, pay) {
  if (!T) return `<h3>The watch's board</h3><p class="wb-say">${svg('<path d="M6 17h12l-1.500-2V10a4.500 4.500 0 0 0-9 0v5zM10.500 20h3"/>')}<span>Names, and the hours they stand. The bell at the gate rings when they need somebody else.</span></p><button type="button" class="ghost" data-wb="close">Close <kbd>Esc</kbd></button>`;
  const dots = Array.from({ length: 7 }, (_, i) => `<i class="${i < T.n % 7 || (T.n && T.n % 7 === 0 && T.held) ? 'on' : ''}"></i>`).join('');
  return `<header><small>${T.held ? 'Tonight is held' : 'The watch, tonight'}</small><h3>${esc(T.title)}</h3></header>
    <p class="wb-say">${ICON[T.night] || ICON.plain}<span><b>${esc(T.name)}</b>${esc(T.say)}</span></p>
    <p class="wb-pay">${T.held ? 'You have been paid for today. Stand with them again if you like, for the love of it. There is another one tomorrow.' : `<b>+${pay.exp.toLocaleString()}</b> EXP <b>+${pay.gold.toLocaleString()}</b> gold <b>+${pay.tokens}</b> Wish Tokens`}</p>
    <div class="wb-nights"><span class="wb-dots" aria-hidden="true">${dots}</span><p><b>${T.n}</b> night${T.n === 1 ? '' : 's'} held with the watch. ${T.next ? `Night ${T.next} pays three times the tokens. ` : ''}A day away costs you nothing.</p></div>
    <p class="wb-ned">${esc(NED[T.rank] || NED[0])}</p>
    <div class="wb-two"><button type="button" class="ghost" data-wb="close">Not now <kbd>Esc</kbd></button><button type="button" class="primary" data-wb="go">${T.held ? 'Stand with them again' : 'Stand with them'} <kbd>F</kbd></button></div>`;
}
export function makeWatchBoard({ world, send, sfx, pay, hint }) {
  const el = document.createElement('div'); el.id = 'watch-board'; el.className = 'hidden'; el.dataset.esc = ''; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', "The watch's board"); document.body.appendChild(el);
  const close = () => el.classList.add('hidden'), go = () => { const w = world(), T = w && w.watchBoard(); close(); if (!T) return; const why = w.battleWhy ? w.battleWhy(T.id) : null; if (why) return hint(why); send({ type: 'battle', do: 'watch' }); };
  el.addEventListener('click', (e) => { const b = e.target.closest('[data-wb]'); if (!b) return; sfx.ui(); if (b.dataset.wb === 'go') go(); else close(); });
  addEventListener('keydown', (e) => { if (el.classList.contains('hidden') || e.repeat || !/^(f|F|Enter)$/.test(e.key)) return; e.preventDefault(); e.stopPropagation(); sfx.ui(); if (el.querySelector('[data-wb=go]')) go(); else close(); }, true);
  return { el, close, open() { const w = world(); if (!w) return; el.innerHTML = watchHtml(w.watchBoard(), pay(w)); el.classList.remove('hidden'); const b = el.querySelector('.primary'); if (b) b.focus({ preventScroll: true }); } };
}
/** What the card at the end of a night says under the count. */
export const heldHtml = (H) => (!H ? '' : !H.first ? '<p>That was for the love of it. The next one that pays is tomorrow.</p>' : `<p class="wb-paid"><b>+${(H.exp || 0).toLocaleString()}</b> EXP <b>+${H.gold.toLocaleString()}</b> gold <b>+${H.tokens}</b> Wish Tokens</p><p>${H.n === 1 ? 'Your first night' : `Night <b>${H.n}</b>`} with the watch.${H.mark ? ' They gave you three times the tokens for it.' : ''}${H.up ? ` ${NED[H.up]}` : ''}</p>`);
