// (2.74.0) A laptop with two graphics chips, and a browser that draws with the small one. Ko Ko, 27 Dec 2026: "Perhaps a guided tutorial to set up with images so the process of enabling the GPU for their
// browser is as easy as possible." A web page may not choose the chip, nor open the browser's own pages; but Chrome and its relatives have one switch for it (developer.chrome.com, WebGPU troubleshooting:
// chrome://flags/#force-high-performance-gpu). So: three pictures, a button that copies the address, and when they are back the game looks which card is drawing it and says so. Nobody needs it to play.
import { gpuKind, gpuSay } from './gpu.js';

/** The browser's own name for its settings pages, or '' where there is no such switch (Firefox, Safari, a phone, not Windows). */
export function flagHome(ua, brands = []) {
  if (!/Windows/.test(ua) || /Mobile|Firefox/.test(ua) || !/Chrome\//.test(ua)) return '';
  if (/Edg\//.test(ua)) return 'edge'; if (/OPR\//.test(ua)) return 'opera'; if (/Vivaldi/.test(ua)) return 'vivaldi'; if (brands.some((b) => /brave/i.test(b))) return 'brave';
  return 'chrome';
}
export const flagAddress = (home) => `${home}://flags/#force-high-performance-gpu`;
/** Whether to offer it. */
export const guideFits = (gpu, home) => !!home && ['weak', 'built-in'].includes(gpuKind(gpu));
/** After it was tried: 'worked', 'same' (still the small chip), or null (never tried, or already said). */
export function guideAfter(asked, gpu) {
  if (!asked || !gpu) return null;
  if (asked.gpu === gpu) return 'same';
  return gpuKind(gpu) === 'card' || gpuKind(gpu) === 'old' ? 'worked' : null;
}

export function openGpuGuide({ gpu, home, onCopied, sound = () => {} }) {
  document.querySelector('#gpu-guide')?.remove();
  const at = flagAddress(home), el = document.createElement('div');
  el.id = 'gpu-guide'; el.dataset.esc = '1'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'gg-h');
  const bar = (inner, addr) => `<div class="gg-win"><div class="gg-tabs"><i></i><i></i></div><div class="gg-bar"><span class="gg-addr${addr ? ' lit' : ''}">${at}</span></div>${inner}</div>`;
  el.innerHTML = `<div class="gg-in">
    <button type="button" class="cc-close" aria-label="Close">&times;</button>
    <h2 id="gg-h">Use your gaming card</h2>
    <p class="gg-lead">Your browser is drawing the game with the small chip, <b class="gg-chip"></b>. If this laptop has a gaming card as well, one switch gives it to the browser. It takes about 20 seconds, once.</p>
    <ol>
      <li>${bar('<div class="gg-page"></div>', true)}<h3>Open this page</h3><p>Copy the address, open a new tab, paste it and press <kbd>Enter</kbd>.</p><button type="button" class="primary gg-copy">Copy the address</button></li>
      <li>${bar('<div class="gg-page"><div class="gg-row"><b>Force high performance GPU</b><span></span><span></span><em class="lit">Enabled &#9662;</em></div><div class="gg-row dim"><b></b><span></span><em></em></div></div>')}<h3>Choose Enabled</h3><p>It is the one at the top, marked. Change its box to <b>Enabled</b>.</p></li>
      <li>${bar('<div class="gg-page"><div class="gg-row dim"><b></b><span></span><em></em></div><div class="gg-foot"><span></span><em class="lit">Relaunch</em></div></div>')}<h3>Press Relaunch</h3><p>The browser closes and comes back with its tabs. The game tells you if it worked.</p></li>
    </ol>
    <p class="gg-foot-note">Only the small chip in this computer? Then nothing changes, and the game goes on as it is. To undo it, set the box back to <b>Default</b>.</p></div>`;
  el.querySelector('.gg-chip').textContent = gpuSay(gpu);
  document.body.appendChild(el);
  const close = () => { el.remove(); window.removeEventListener('keydown', key, true); };
  const key = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } };
  window.addEventListener('keydown', key, true);
  el.addEventListener('click', (e) => { if (e.target === el || e.target.closest('.cc-close')) close(); });
  const copy = el.querySelector('.gg-copy');
  copy.addEventListener('click', async () => {
    sound(); let ok = false;
    try { await navigator.clipboard.writeText(at); ok = true; } catch { /* by hand, below */ }
    if (!ok) { const s = window.getSelection(), r = document.createRange(); r.selectNodeContents(el.querySelector('.gg-addr')); s.removeAllRanges(); s.addRange(r); try { ok = document.execCommand('copy'); } catch { ok = false; } }
    copy.textContent = ok ? 'Copied. Now a new tab, and paste' : 'Select the address above and copy it';
    el.querySelectorAll('li')[1].classList.add('next'); if (onCopied) onCopied();
  });
  copy.focus();
  return close;
}
