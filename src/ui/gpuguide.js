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

/**
 * Whether to stop somebody at the door over it, before they play. Ko Ko, 27 Dec 2026: "this sounds too much like a suggestion, thus players will likely ignore this (i totally would) and suffer from the low
 * game quality". So it is not a suggestion: it says what is wrong and offers the fix, and playing as it is is the small way out. Only where there is likely a card to turn on: a processor with eight threads or
 * more (the office laptops with nothing but the small chip mostly have fewer). `said`: { n: how often it was turned down, t: when }. It comes back after three days, three times in all.
 */
export function gateDue(gpu, home, threads, said, now) {
  if (!guideFits(gpu, home) || !(threads >= 8)) return false;
  return !said || (said.n < 3 && now - said.t > 3 * 864e5);
}
const NAMES = { chrome: 'Chrome', edge: 'Edge', opera: 'Opera', vivaldi: 'Vivaldi', brave: 'Brave' };

/** The stop at the door. `onFix`: they will do it; `onPlay`: as it is. */
export function openGpuGate({ gpu, home, onFix, onPlay }) {
  document.querySelector('#gpu-gate')?.remove();
  const el = document.createElement('div'), B = NAMES[home] || 'Your browser';
  el.id = 'gpu-gate'; el.dataset.esc = '1'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'gt-h');
  el.innerHTML = `<div class="gt-in">
    <h2 id="gt-h">This is not how Afterwish should look</h2>
    <p>${B} is running it on the weak chip built into your processor. If your PC has an NVIDIA or AMD card, that card is sitting idle.</p>
    <figure><img alt="" src="art/gfx_compare.webp" width="1120" height="400"><figcaption><span>Now</span><span>With your graphics card</span></figcaption></figure>
    <div class="gt-go"><button type="button" class="primary big gt-fix">Turn on my graphics card</button><small>20 seconds, once. The game is smoother and sharper after.</small></div>
    <button type="button" class="link-btn gt-play">Play slower for now</button></div>`;
  document.body.appendChild(el);
  const close = () => { el.remove(); window.removeEventListener('keydown', key, true); };
  const key = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); onPlay(); } };
  window.addEventListener('keydown', key, true);
  el.querySelector('.gt-fix').addEventListener('click', () => { close(); onFix(); });
  el.querySelector('.gt-play').addEventListener('click', () => { close(); onPlay(); });
  el.querySelector('.gt-fix').focus();
  return close;
}

/** The guide. `then`: what they were on their way to (Play), if it was opened at the door. */
export function openGpuGuide({ gpu, home, onCopied, sound = () => {}, then = null }) {
  document.querySelector('#gpu-guide')?.remove();
  const at = flagAddress(home), B = NAMES[home] || 'your browser', el = document.createElement('div');
  el.id = 'gpu-guide'; el.dataset.esc = '1'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'gg-h');
  // the page as it looks there, drawn: its bar, its search, the row that matters on top and lit yellow by the browser itself
  const bar = (inner, addr) => `<div class="gg-win"><div class="gg-bar"><i></i><span class="gg-addr${addr ? ' lit' : ''}">${at}</span></div>${inner}</div>`;
  const row = (name, val, on) => `<div class="gg-row${on ? ' on' : ''}"><b>${name}</b><span></span><span></span>${val}</div>`;
  const search = '<div class="gg-search"><u>Search flags</u><s>Reset all</s></div>', other = row('', '<em></em>');
  el.innerHTML = `<div class="gg-in">
    <button type="button" class="cc-close" aria-label="Close">&times;</button>
    <h2 id="gg-h">Turn on your graphics card</h2>
    <ol>
      <li>${bar('<div class="gg-page gg-new"></div>', true)}<h3>Paste this in a new tab</h3><p>${B} does not let a website open this page, so copy it and press <kbd>Ctrl</kbd> <kbd>T</kbd>, <kbd>Ctrl</kbd> <kbd>V</kbd>, <kbd>Enter</kbd>.</p><button type="button" class="primary gg-copy">Copy the address</button></li>
      <li>${bar(`<div class="gg-page">${search}${row('<mark>Force High Performance GPU</mark>', '<em class="yes lit">Enabled</em>', true)}${other}</div>`)}<h3>Set the yellow one to Enabled</h3><p>It is at the top, marked yellow. Leave everything else alone.</p></li>
      <li>${bar(`<div class="gg-page">${row('<mark>Force High Performance GPU</mark>', '<em class="yes">Enabled</em>', true)}${other}<div class="gg-foot"><span></span><em class="lit">Relaunch</em></div></div>`)}<h3>Press Relaunch</h3><p>${B} restarts with your tabs. Come back here, and the game tells you it worked.</p></li>
    </ol>
    <div class="gg-safe"><h3>About the red warning</h3><p>${B} puts a red <b>"experimental features"</b> warning at the top of that page, because the page lists hundreds of its test switches. You change one, and all it does is choose which graphics chip ${B} uses. By ${B === 'Chrome' ? "Chrome's own" : 'its own'} note, the cost is battery: keep a laptop plugged in to play. To undo it, set it back to <b>Default</b>.</p></div>
    <p class="gg-foot-note">Drawing the game now: <span class="gg-chip"></span>. If this PC has no other card, nothing changes and you can play as you are.${then ? ' <button type="button" class="link-btn gg-later">Play slower for now</button>' : ''}</p></div>`;
  el.querySelector('.gg-chip').textContent = gpuSay(gpu);
  document.body.appendChild(el);
  const close = () => { el.remove(); window.removeEventListener('keydown', key, true); };
  const key = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } };
  window.addEventListener('keydown', key, true);
  el.addEventListener('click', (e) => { if (e.target === el || e.target.closest('.cc-close')) close(); else if (e.target.closest('.gg-later')) { close(); then(); } });
  const copy = el.querySelector('.gg-copy');
  copy.addEventListener('click', async () => {
    sound(); let ok = false;
    try { await navigator.clipboard.writeText(at); ok = true; } catch { /* by hand, below */ }
    if (!ok) { const s = window.getSelection(), r = document.createRange(); r.selectNodeContents(el.querySelector('.gg-addr')); s.removeAllRanges(); s.addRange(r); try { ok = document.execCommand('copy'); } catch { ok = false; } }
    copy.textContent = ok ? 'Copied. Now Ctrl T, Ctrl V, Enter' : 'Select the address above and copy it';
    if (onCopied) onCopied();
  });
  copy.focus();
  return close;
}
