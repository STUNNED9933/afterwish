// (2.64.0) The Feat of the Month's card (sim/feats.js): in the Guide (H), and at the head of the Boss Hall (K). The three ranks with what each asks and gives, how far you are,
// how long is left, and who on the server is best at it.
import { FEAT, RANKS, featOf, featRank, monthOf, monthName, monthEnds, cleanFeat, MONTH_GLOWS } from '../sim/feats.js';
import { SPECS } from '../sim/talents.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const css = (n) => '#' + n.toString(16).padStart(6, '0');

/** The card. `board`: the server's list for the month ([{ name, spec, score }], best first), or null. */
export function featCard(p, now = Date.now(), board = null, me = '') {
  const m = monthOf(now), f = featOf(m), R = cleanFeat(p.feat), score = R.month === m ? R.score : null, rank = featRank(f.id, score), glow = MONTH_GLOWS[m % 12];
  const left = Math.max(0, monthEnds(m) - now), days = Math.floor(left / 86400000), open = p.level >= FEAT.from;
  const gives = [`The title <b>${esc(f.name)}</b>`, `The weapon glow <b style="color:${css(glow[1])}">${esc(glow[0])}</b>, ${monthName(m)}'s own`, `The title <b>${esc(f.name)} ★</b>`];
  const rows = f.ranks.map((n, i) => `<li class="r${i + 1}${rank > i ? ' got' : ''}"><i>${rank > i ? '✓' : i + 1}</i><div><b>${RANKS[i + 1]}</b><span>${esc(f.goal(n))}</span></div><em>${gives[i]}</em></li>`).join('');
  const list = (board || []).slice(0, 5).map((b, i) => `<li${b.name && b.name === me ? ' class="me"' : ''}><i>${i + 1}</i><b>${esc(b.name || 'A hero')}</b><span>${esc(SPECS[b.spec] ? SPECS[b.spec].name : '')}</span><em>${esc(f.unit(b.score))}</em></li>`).join('');
  return `<section class="feat-card"><header><div><small>${monthName(m)}'s feat</small><h4>${esc(f.name)}</h4></div><span class="ft-left">${days > 0 ? `${days} day${days === 1 ? '' : 's'} left` : 'Ends today'}</span></header>
    <p>${esc(f.says)}</p>${open ? `<p class="ft-mine">${score != null ? `Your best: <b>${esc(f.unit(score))}</b>` : 'You have no score yet.'}</p>` : `<p class="ft-mine">Opens at level ${FEAT.from}.</p>`}
    <ul class="ft-ranks">${rows}</ul>${f.id === 'echo' ? '' : `<p class="ft-note">The Echo Gauntlet has the same six bosses for everyone each week, at your own level. It is at the Echo Ring in Haven. The rewards are looks only.</p>`}
    ${list ? `<h5>Best on the server</h5><ol class="ft-board">${list}</ol>` : ''}</section>`;
}
/** The same in one line, where there is no room for the card (the Boss Hall). */
export function featRow(p, now = Date.now()) {
  const m = monthOf(now), f = featOf(m), R = cleanFeat(p.feat), score = R.month === m ? R.score : null, rank = featRank(f.id, score);
  if (p.level < FEAT.from) return '';
  const next = rank < 3 ? `${RANKS[rank + 1]}: ${f.goal(f.ranks[rank])}` : 'Gold reached';
  return `<div class="feat-row"><b>${monthName(m)}'s feat: ${esc(f.name)}</b><span>${score != null ? `Your best: ${esc(f.unit(score))}. ` : ''}${esc(next)}</span><em>The Guide <kbd>H</kbd></em></div>`;
}
/** One line for the boss result card: what this fight did for the month's feat ('' when it did not count). */
export function featLine(r) {
  if (!r) return '';
  const f = Object.assign({ id: r.id }, featOf(monthOf(Date.now())));
  if (f.id !== r.id) return '';
  if (r.sofar) return `${f.name}: ${f.unit(r.score)} so far, ${r.sofar} of 6 floors`;
  return `${f.name}: ${f.unit(r.score)}${r.nb ? (r.rank ? `, ${RANKS[r.rank]}` : ', your best yet') : ` (best ${f.unit(r.best)})`}`;
}
