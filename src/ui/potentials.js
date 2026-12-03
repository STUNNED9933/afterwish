// (1.17) The Potential tab: every worn Eternal or Immortal piece, its grade and three lines, and a roll for each.
import { SLOTS, SLOT_NAMES, itemName } from '../sim/items.js';
import { POT_GRADES, POT_LINES, POT_UP, POT_MAX, canPotential } from '../sim/potentials.js';

const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/** Draw the tab into `el`. ui.lock[slot]: the index of the line to keep through the next roll (a Starseal). */
export function renderPotentials(el, world, ui, send, redraw) {
  const p = world.player;
  const glass = p.wishglass || 0, seals = p.starseal || 0;
  const rows = SLOTS.map((slot) => {
    const it = p.equipped[slot];
    if (!canPotential(it)) {
      return `<div class="pt-row off"><div class="pt-slot">${esc(SLOT_NAMES[slot] || slot)}</div><div class="pt-none">${it ? 'Only Eternal and Immortal pieces carry a Potential.' : 'Nothing worn here.'}</div></div>`;
    }
    const pot = it.pot;
    const g = pot ? pot.g : 0;
    const G = POT_GRADES[g];
    const lock = ui.lock[slot];
    const lines = pot && pot.l.length
      ? pot.l.map(([id, v], i) => {
        const L = POT_LINES[id];
        const kept = lock === i;
        return `<label class="pt-line${kept ? ' kept' : ''}" title="${seals > 0 ? 'Keep this line through the next roll (uses a Starseal)' : 'Keeping a line takes a Starseal'}"><input type="checkbox" data-lock="${slot}:${i}"${kept ? ' checked' : ''}${seals > 0 || kept ? '' : ' disabled'}> ${esc(L ? L.text(v) : id)}</label>`;
      }).join('')
      : '<div class="pt-none">No Potential yet: the first Wishglass gives it a Rare one.</div>';
    const U = POT_UP[g];
    const pity = U ? `<div class="pt-pity" title="Every roll here may raise the grade (${(U.chance * 100).toFixed(1)}%); after ${U.pity} rolls without, it always does"><i style="width:${Math.min(100, ((pot.n || 0) / U.pity) * 100)}%"></i><span>${pot.n || 0} / ${U.pity} to a sure ${POT_GRADES[g + 1].name}</span></div>` : g >= POT_MAX ? '<div class="pt-pity top"><span>The highest grade</span></div>' : '';
    const cost = `1 Wishglass${lock != null ? ' + 1 Starseal' : ''}`;
    return `<div class="pt-row" style="--pt:${G ? G.color : '#8a8f9c'}">
      <div class="pt-slot">${esc(SLOT_NAMES[slot] || slot)}<small>${esc(itemName(it))}</small></div>
      <div class="pt-grade">${G ? esc(G.name) : '—'}</div>
      <div class="pt-lines">${lines}</div>
      ${pity}
      <button type="button" class="pt-roll" data-roll="${slot}"${glass > 0 && (lock == null || seals > 0) ? '' : ' disabled'}>${pot ? 'Roll again' : 'Give it a Potential'} · ${cost}</button>
    </div>`;
  }).join('');
  el.innerHTML = `<div class="pt-head"><b>Potential</b><span class="pt-have"><b>${glass}</b> Wishglass · <b>${seals}</b> Starseal${seals === 1 ? '' : 's'}</span></div>
    <p class="setting-desc">Each Eternal or Immortal piece can carry three random lines. A Wishglass rolls all three again, and may raise the grade (Rare, Epic, Mythic, Wish): the first line is always of the grade. Tick a line to keep it through the next roll, for a Starseal. Potentials work everywhere, and Nightmare's bosses never measure them, so on Nightmare they shorten every fight and let you take on bosses wagered above your measure. Wishglass comes only from risk: bosses wagered on Nightmare, the cursed chest, and now and then a Nightmare elite.</p>
    <div class="pt-rows">${rows}</div>`;
  el.querySelectorAll('[data-lock]').forEach((b) => b.addEventListener('change', () => {
    const [slot, i] = b.dataset.lock.split(':');
    ui.lock[slot] = b.checked ? +i : null;
    redraw();
  }));
  el.querySelectorAll('[data-roll]').forEach((b) => b.addEventListener('click', () => {
    const slot = b.dataset.roll;
    const lock = ui.lock[slot];
    send({ type: 'potRoll', slot, lock: lock == null ? null : lock });
    ui.lock[slot] = null; // (a kept line is kept once: tick it again for the next)
    setTimeout(redraw, 60);
    setTimeout(redraw, 600); // (online, the roll comes back a moment later)
  }));
}
