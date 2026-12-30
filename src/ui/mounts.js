// (2.103.0) The mounts' window: every one there is, whether it is yours and how it is come by, and which one comes when it is called (sim/mounts.js).
import { MOUNTS, MOUNT_IDS, mountsOf, mountOf, mountCount } from '../sim/mounts.js';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export function createMountsWindow({ player, pick, sound, auto, setAuto }) {
  const el = document.createElement('section'); el.id = 'mounts'; el.className = 'hidden'; el.dataset.esc = ''; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Mounts'); document.body.appendChild(el);
  const close = () => { el.classList.add('hidden'); };
  function draw() {
    const p = player(); if (!p) return; const have = mountsOf(p), on = mountOf(p);
    el.innerHTML = `<div class="mt-card"><header><h2>Mounts</h2><button type="button" class="ghost" data-close>Close <kbd>Esc</kbd></button></header>
      <p class="mt-lead"><kbd>Y</kbd> gets you on and off, <kbd>Shift</kbd>+<kbd>Y</kbd> opens this. <kbd>E</kbd> is a gallop. Every mount is as fast as every other, so ride the one you like.</p>
      <div class="mt-row">${MOUNT_IDS.map((id) => { const M = MOUNTS[id], mine = have.includes(id); return `<button type="button" class="mt-one${mine ? '' : ' shut'}${on === id ? ' on' : ''}" data-id="${id}" ${mine ? '' : 'aria-disabled="true"'}><img src="mounts/${id}.webp" alt="" draggable="false"><b>${esc(M.name)}</b><span>${esc(mine ? M.what : M.how)}</span><i>${on === id ? 'Rides with you' : mine ? 'Ride this one' : mountCount(p, id) || 'Not yet'}</i></button>`; }).join('')}</div>
      <label class="mt-auto"><input type="checkbox" ${auto() ? 'checked' : ''}> Go and Ride there put me on my mount</label></div>`;
  }
  el.addEventListener('click', (e) => {
    if (e.target === el || e.target.closest('[data-close]')) return close();
    const b = e.target.closest('.mt-one'); if (!b || b.classList.contains('shut')) return; pick(b.dataset.id); sound(); setTimeout(draw, 60);
  });
  el.addEventListener('change', (e) => { if (e.target.closest('.mt-auto')) setAuto(e.target.checked); });
  return { open() { draw(); el.classList.remove('hidden'); }, close, toggle() { if (el.classList.contains('hidden')) this.open(); else close(); }, get on() { return !el.classList.contains('hidden'); } };
}
