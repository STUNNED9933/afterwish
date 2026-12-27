// (2.71.0) Moonpetals on the page (sim/petals.js): the balance and the prices in the Cash Shop, your bug reports in Send feedback, and the owner's desk of reports.
import { PETAL_SHOP, BUG_MARKS, BUG_IDS, petalText, cheapest } from '../sim/petals.js';
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** The petal: one pale petal with a crescent of moonlight in it. */
export const petalIcon = (cls = '') => `<svg class="petal-ico ${cls}" viewBox="0 0 32 32" aria-hidden="true"><path d="M16 30C5 24 2.500 13.500 9 5.500c2-2.500 4.500-3.700 7-1.900 2.500-1.800 5-.6 7 1.900 6.500 8 4 18.500-7 24.500Z" fill="#cdd9ff" stroke="#33407e" stroke-width="1.600" stroke-linejoin="round"/><path d="M16 30C5 24 2.500 13.500 9 5.500c1.500-1.900 3.200-3 5-2.800-6 8-5.500 18 2 27.300Z" fill="#fff" opacity=".7"/><path d="M19.500 9.500a7 7 0 1 0 2.300 10.300 5.800 5.800 0 0 1-2.300-10.300Z" fill="#fff6d2" opacity=".95"/></svg>`;

const day = (at) => new Date(at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
const paidList = ['small', 'real', 'serious', 'critical'];

/** The top of the Cash Shop: what you have and how it is earned. `P`: the server's last word ({ n, own, log, reports }) or null. */
export function petalHead(P) {
  if (!P || P.off) return `<div class="petal-head"><div class="petal-have">${petalIcon('big')}<div><b>Moonpetals</b><span>Kept with your account. Play online to see yours.</span></div></div></div>`;
  return `<div class="petal-head">
    <div class="petal-have">${petalIcon('big')}<div><b>${Number(P.n).toLocaleString('en-US')}</b><span>Moonpetals, shared by all your heroes</span></div></div>
    <div class="petal-how"><b>How to get them</b><span>Report a bug nobody has reported yet. Once it is confirmed: ${paidList.map((k) => `${BUG_MARKS[k].short.toLowerCase()} ${petalIcon('tiny')}${BUG_MARKS[k].pays.toLocaleString('en-US')}`).join(', ')}.</span><span>They cannot be bought yet, or traded.</span></div>
    <button type="button" class="ghost" data-petal-report>Report a bug</button>
  </div>`;
}
/** A skin's price and what can be done with it. */
export function petalPrice(P, skin) {
  if (!P || P.off) return `<span class="petal-price">${petalIcon()}${skin.petals}</span>`;
  const short = skin.petals - P.n;
  return `<span class="petal-price${short > 0 ? ' short' : ''}">${petalIcon()}${skin.petals}</span> <button type="button" class="${short > 0 ? 'ghost' : 'primary'}" data-petal-buy="skin:${skin.id}"${short > 0 ? ' disabled' : ''}>${short > 0 ? `${short} short` : 'Buy'}</button>`;
}

/** Your own reports, for the Send feedback window. */
export function reportsHtml(P) {
  if (!P || P.off) return '';
  const C = cheapest();
  const lead = `<p class="fb-reward">${petalIcon()}<span><b>Bugs pay.</b> The first to report a bug gets ${BUG_MARKS.small.pays} to ${BUG_MARKS.critical.pays.toLocaleString('en-US')} Moonpetals once it is confirmed, and the title Bug Catcher.${C ? ` A damage skin costs ${C.price}.` : ''}</span></p>`;
  if (!P.reports || !P.reports.length) return lead;
  return `${lead}<details class="fb-mine"><summary>Your reports (${P.reports.length})</summary>${P.reports.map((r) => `<div class="fb-r ${r.as}"><b>#${r.id}</b><span>${esc(r.text)}</span><i>${BUG_MARKS[r.as].name}${r.paid ? ` ${petalIcon('tiny')}${r.paid}` : ''}</i></div>`).join('')}</details>`;
}
/** What to say when a report was marked. */
export function newsText(x) {
  const M = BUG_MARKS[x.as];
  if (x.paid) return `Your bug report #${x.id} was confirmed. ${petalText(x.paid)} for you: thank you.`;
  if (x.as === 'known') return `Your bug report #${x.id}: it was known already. Thank you all the same.`;
  if (x.as === 'no') return `Your bug report #${x.id} was read. It turned out not to be a bug.`;
  return `Your bug report #${x.id}: ${M ? M.name.toLowerCase() : 'read'}.`;
}

/** The owner's desk. `D`: { as, page, pages, of, open, rows, said }. */
export function deskHtml(D) {
  if (!D) return '<p class="setting-desc">Asking the server...</p>';
  const row = (r) => `<div class="bd-row ${r.as}"><div class="bd-top"><b>#${r.id}</b><span>${esc(r.name)}${r.level ? `, level ${r.level}` : ''}${r.cls ? ` ${esc(r.cls)}` : ''}</span><span>${esc(r.map || '')}</span><span>${day(r.at)}</span>${r.files ? `<span>${r.files} file${r.files === 1 ? '' : 's'} on the server</span>` : ''}${r.as !== 'open' ? `<i>${BUG_MARKS[r.as].name}${r.paid ? `, ${r.paid} paid` : ''}</i>` : ''}</div>
    <p>${esc(r.text)}</p>
    <div class="bd-marks">${BUG_IDS.filter((k) => k !== 'open').map((k) => `<button type="button" class="${r.as === k ? 'primary' : 'ghost'} tiny" data-mark="${k}" data-id="${r.id}" title="${esc(BUG_MARKS[k].how || BUG_MARKS[k].name)}">${BUG_MARKS[k].short}${BUG_MARKS[k].pays ? ` ${petalIcon('tiny')}${BUG_MARKS[k].pays}` : ''}</button>`).join('')}</div></div>`;
  return `<div class="bd-tabs"><button type="button" class="${D.as === 'open' ? 'primary' : 'ghost'}" data-list="open">Waiting (${D.open})</button><button type="button" class="${D.as === 'read' ? 'primary' : 'ghost'}" data-list="read">Marked</button><span role="status">${esc(D.said || '')}</span></div>
    ${D.rows.length ? D.rows.map(row).join('') : `<p class="setting-desc">${D.as === 'open' ? 'Nothing is waiting.' : 'Nothing marked yet.'}</p>`}
    ${D.pages > 1 ? `<div class="bd-pages"><button type="button" class="ghost" data-page="${D.page - 1}"${D.page ? '' : ' disabled'}>Back</button><span>Page ${D.page + 1} of ${D.pages}</span><button type="button" class="ghost" data-page="${D.page + 1}"${D.page < D.pages - 1 ? '' : ' disabled'}>Next</button></div>` : ''}`;
}
export { PETAL_SHOP };
