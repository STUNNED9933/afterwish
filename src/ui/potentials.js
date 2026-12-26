// (1.17) The Potential tab: every worn piece that can carry one (14 Dec: Rare and up), its grade and three lines, and a
// roll for each with the cube chosen (each cube raises the grade only so far: CUBES).
import { SLOTS, SLOT_NAMES, itemName } from '../sim/items.js';
import { POT_GRADES, POT_LINES, POT_UP, POT_MAX, canPotential, CUBES, CUBE_IDS, cubeCount, SEALED, sealedFor, sealedCount } from '../sim/potentials.js';

const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/** Draw the tab into `el`. ui.lock[slot]: the index of the line to keep through the next roll (a Starseal). */
export function renderPotentials(el, world, ui, send, redraw) {
  const p = world.player;
  const seals = p.starseal || 0;
  if (ui.cube !== 'sealed' && (!ui.cube || !CUBES[ui.cube])) ui.cube = CUBE_IDS.find((id) => cubeCount(p, id) > 0) || 'prism'; // the cube in hand
  const sealed = ui.cube === 'sealed', C = sealed ? SEALED : CUBES[ui.cube]; // (2.50.0) Sealed Prisms: each for gear up to its own tier
  const rows = SLOTS.map((slot) => {
    const it = p.equipped[slot];
    if (!canPotential(it)) {
      return `<div class="pt-row off"><div class="pt-slot">${esc(SLOT_NAMES[slot] || slot)}</div><div class="pt-none">${it ? 'Only pieces Rare and up carry Bonus Lines.' : 'Nothing worn here.'}</div></div>`;
    }
    const pot = it.pot;
    const g = pot ? pot.g : 0;
    const G = POT_GRADES[g];
    const lock = ui.lock[slot];
    const lines = pot && pot.l.length
      ? pot.l.map(([id, v], i) => {
        const L = POT_LINES[id];
        const kept = lock === i;
        return `<label class="pt-line${kept ? ' kept' : ''}" title="${seals > 0 ? 'Keep this line through the next roll (uses a Starseal)' : 'Keeping a line takes a Starseal (Crake, in Haven, for shards)'}"><input type="checkbox" data-lock="${slot}:${i}"${kept ? ' checked' : ''}${seals > 0 || kept ? '' : ' disabled'}> ${esc(L ? L.text(v) : id)}</label>`;
      }).join('')
      : '<div class="pt-none">No Bonus Lines yet. The first prism gives it three.</div>';
    const U = POT_UP[g];
    const pity = U ? `<div class="pt-pity" title="Every roll here may raise the grade (${(U.chance * 100).toFixed(1)}%); after ${U.pity} rolls without, it always does"><i style="width:${Math.min(100, ((pot.n || 0) / U.pity) * 100)}%"></i><span>${pot.n || 0} / ${U.pity} to a sure ${POT_GRADES[g + 1].name}</span></div>` : g >= POT_MAX ? '<div class="pt-pity top"><span>The highest grade</span></div>' : '';
    const st = sealed ? sealedFor(p, it) : null, have = sealed ? (st == null ? 0 : p.sealed[st]) : cubeCount(p, ui.cube);
    const over = g > C.max; // past what this cube reaches
    const cost = `1 ${C.name}${sealed && st != null ? ` (${st})` : ''}${lock != null ? ' + 1 Starseal' : ''}`;
    return `<div class="pt-row" style="--pt:${G ? G.color : '#8a8f9c'}">
      <div class="pt-slot">${esc(SLOT_NAMES[slot] || slot)}<small>${esc(itemName(it))}</small></div>
      <div class="pt-grade">${G ? esc(G.name) : '—'}</div>
      <div class="pt-lines">${lines}</div>
      ${pity}
      <button type="button" class="pt-roll" data-roll="${slot}"${have > 0 && !over && (lock == null || seals > 0) ? '' : ' disabled'}${over ? ` title="A ${esc(C.name)} reaches only ${POT_GRADES[C.max].name}"` : ''}>${pot ? 'Roll again' : 'Give it Bonus Lines'} · ${cost}</button>
    </div>`;
  }).join('');
  const picker = CUBE_IDS.map((id) => `<button type="button" class="pt-cube${id === ui.cube ? ' on' : ''}" data-cube="${id}" style="--cc:${CUBES[id].color}" title="${esc(CUBES[id].name)}: raises a piece up to ${POT_GRADES[CUBES[id].max].name}. From ${esc(CUBES[id].from)}."><b>${cubeCount(p, id)}</b> ${esc(CUBES[id].name)}<small>to ${POT_GRADES[CUBES[id].max].name}</small></button>`).join('')
    + `<button type="button" class="pt-cube${sealed ? ' on' : ''}" data-cube="sealed" style="--cc:${SEALED.color}" title="${SEALED.name}: raises a piece up to ${POT_GRADES[SEALED.max].name}, on gear no higher than the boss it came from. From ${SEALED.from}."><b>${sealedCount(p)}</b> ${SEALED.name}<small>${sealedCount(p) ? Object.entries(p.sealed).map(([t, n]) => `${n} for level ${t}`).join(', ') : `to ${POT_GRADES[SEALED.max].name}`}</small></button>`;
  el.innerHTML = `<div class="pt-head"><b>Bonus Lines</b><span class="pt-have"><b>${seals}</b> Starseal${seals === 1 ? '' : 's'}</span></div>
    <div class="pt-cubes" role="radiogroup" aria-label="The prism to roll with">${picker}</div>
    <p class="setting-desc">Every piece Rare and up can carry three random lines. A prism rolls all three again and may raise the grade (Rare, Epic, Mythic, Immortal, Eternal), but only as far as its own: the first line is always of the grade, the others often one below. A Starseal keeps one line as it is.</p>
    <div class="pt-rows">${rows}</div>`;
  el.querySelectorAll('[data-cube]').forEach((b) => b.addEventListener('click', () => { ui.cube = b.dataset.cube; redraw(); }));
  el.querySelectorAll('[data-lock]').forEach((b) => b.addEventListener('change', () => {
    const [slot, i] = b.dataset.lock.split(':');
    ui.lock[slot] = b.checked ? +i : null;
    redraw();
  }));
  el.querySelectorAll('[data-roll]').forEach((b) => b.addEventListener('click', () => {
    const slot = b.dataset.roll;
    const lock = ui.lock[slot];
    send({ type: 'potRoll', slot, lock: lock == null ? null : lock, cube: ui.cube });
    ui.lock[slot] = null; // (a kept line is kept once: tick it again for the next)
    setTimeout(redraw, 60);
    setTimeout(redraw, 600); // (online, the roll comes back a moment later)
  }));
}
