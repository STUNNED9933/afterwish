// (gear rework, stage 8, 14 December 2026) The gear window's Storage tab: the account's storage (sim/gearsources.js). (2.56.0: crafting and the Boss Coin shop were here too; they
// are with the people who do them now: ui/trader.js.) Ko Ko: gear "mostly from bosses, quests, crafting and shops"; low gear to "an account
// storage, to pass to your other characters while they level".
import { GEAR_SLOTS } from '../sim/gear.js';
import { STASH_SIZE } from '../sim/gearsources.js';
import { itemName } from '../sim/items.js';
import { stashBetter } from '../sim/altgear.js'; // (2.67.0)

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/**
 * Draw the tab into `root`. `send(cmd)` runs a command; `cell(item)` makes an item's square with its tooltip (the gear
 * window's own, so pieces look the same everywhere).
 */
export function renderForge(root, world, send, cell, keeper = null) {
  const p = world.player, town = world.inTown ? world.inTown(p) : !!(world.map && world.map.safe);
  root.innerHTML = '';
  const section = (title, note) => {
    const s = document.createElement('section');
    s.className = 'fg-sec';
    s.innerHTML = `<h3>${esc(title)}</h3>${note ? `<p class="fg-note">${note}</p>` : ''}`;
    root.appendChild(s);
    return s;
  };
  if (keeper) { // (2.77.2) opened by talking to a storage keeper (sim/keepers.js)
    const k = document.createElement('div');
    k.className = 'fg-keeper';
    k.innerHTML = `<img src="portraits/${esc(keeper.face)}.webp" alt=""><div><b>${esc(keeper.name)}</b><p>${esc(keeper.line).replace(/\n\n/g, '</p><p>')}</p></div>`;
    root.appendChild(k);
  }
  // ---- the account's storage
  const stash = (p.stash && p.stash.items) || [];
  const st = section(`Storage: ${stash.length} of ${STASH_SIZE}`, town ? 'All your heroes share it. <b>Click a piece</b> to move it in or out.' : 'All your heroes share it. <b>Talk to a storage keeper in any town to use it.</b>');
  const grid = (items, cmd, label) => {
    const g = document.createElement('div');
    g.className = 'fg-grid';
    g.setAttribute('aria-label', label);
    items.forEach((it, i) => {
      if (!it || !GEAR_SLOTS.includes(it.slot)) return;
      const c = cell(it);
      c.classList.add('fg-cell');
      if (cmd === 'stashTake' && ups.includes(i)) c.classList.add('fg-up');
      c.title = `${itemName(it)}: ${town ? (cmd === 'stashPut' ? 'put in storage' : 'take out') : 'in a town'}`;
      if (town && !it.locked) { c.style.cursor = 'pointer'; c.addEventListener('click', () => send({ type: cmd, index: i })); }
      g.appendChild(c);
    });
    if (cmd === 'stashTake') while (g.children.length < STASH_SIZE) { const e = document.createElement('span'); e.className = 'cell'; g.appendChild(e); } // (2.56.0) its slots, empty ones too
    else if (!g.children.length) g.innerHTML = '<p class="fg-note">No pieces in your bag.</p>';
    return g;
  };
  // (2.67.0) what is there for this hero: better than what it wears, and of a level it has. One a slot, the best
  const best = {};
  stash.forEach((it, i) => { if (stashBetter(it, p, world.cls, p.spec) && (!best[it.slot] || stashBetter(it, { level: p.level, equipped: { [it.slot]: stash[best[it.slot].i] } }, world.cls, p.spec))) best[it.slot] = { i }; });
  const ups = Object.values(best).map((o) => o.i).sort((a, b) => b - a);
  if (ups.length) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'primary fg-take'; b.disabled = !town;
    b.textContent = `Take ${ups.length} better piece${ups.length === 1 ? '' : 's'}${town ? '' : ' (in a town)'}`;
    b.addEventListener('click', () => { for (const i of ups) send({ type: 'stashTake', index: i }); }); // (from the last, so the places before it stay)
    st.appendChild(b);
  }
  const h1 = document.createElement('h4'); h1.textContent = 'In storage'; st.appendChild(h1);
  st.appendChild(grid(stash, 'stashTake', 'In storage'));
  const h2 = document.createElement('h4'); h2.textContent = 'In your bag'; st.appendChild(h2);
  st.appendChild(grid(p.bag || [], 'stashPut', 'In your bag'));
}
