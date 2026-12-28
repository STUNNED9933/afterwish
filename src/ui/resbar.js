// (28 Dec 2026) Resonance, as a bar. Ko Ko: "trying to enter caelum with insufficient resonance should trigger an warning with a bar to demonstrate how much resonance they are lacking. The bar should also show how much they are
// lacking or how much they have excess just like arcane force at the side when in an arcane river map." One drawing for both: beside the map while you stand in a land that asks for some, and in the question before you go in.
import { emberScale } from '../sim/endgame.js';

export const RES_ICON = '<svg class="rb-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.8 21 7v10l-9 5.2L3 17V7z" fill="#1b2340" stroke="#b7a4ff" stroke-width="1.6"/><path d="M12 6.2 16.6 12 12 17.8 7.4 12z" fill="#d9ccff"/><path d="M12 6.2V17.8M7.4 12h9.2" stroke="#6e58c8" stroke-width="1"/></svg>';
/** What being `have` of `need` does, in a few words. */
export function resEffect(have, need) {
  const s = emberScale(have, need);
  if (have >= need) return 'You fight at full strength here.';
  if (s.one) return `Below half (${Math.ceil(need / 2)}): every blow you land is 1.`;
  return `Your blows land at ${Math.round(s.dealt * 100)}%. Theirs hit ${Math.max(1, Math.round((s.taken - 1) * 100))}% harder.`;
}
export function resBarHtml(have, need, { note = true } = {}) {
  const over = have - need, top = Math.max(need * 1.25, have), pc = (n) => `${Math.max(0, Math.min(100, (n / top) * 100)).toFixed(1)}%`, st = over >= 0 ? 'ok' : have * 2 < need ? 'bad' : 'low';
  return `<div class="rb ${st}" role="img" aria-label="Resonance ${have} of ${need}: ${over >= 0 ? `${over} to spare` : `${-over} short`}">
  <div class="rb-head">${RES_ICON}<span>Resonance</span><b>${have}</b><small>/ ${need}</small><em>${over > 0 ? `+${over} to spare` : over === 0 ? 'just enough' : `${-over} short`}</em></div>
  <div class="rb-track"><i class="rb-fill" style="width:${pc(have)}"></i>${over < 0 ? `<i class="rb-gap" style="left:${pc(have)};width:${pc(need - have)}"></i>` : ''}<i class="rb-half" style="left:${pc(need / 2)}"></i><i class="rb-need" style="left:${pc(need)}"></i></div>
  ${note ? `<p>${resEffect(have, need)}</p>` : ''}</div>`;
}
