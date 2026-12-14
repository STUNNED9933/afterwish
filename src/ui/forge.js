// (gear rework, stage 8, 14 December 2026) The Forge tab of the gear window: crafting, the Boss Coin shop, the account's
// storage (sim/gearsources.js). Ko Ko: gear "mostly from bosses, quests, crafting and shops"; low gear to "an account
// storage, to pass to your other characters while they level".
import { GEAR_SETS, GEAR_SLOTS } from '../sim/gear.js';
import { ORE_TIERS, oreId, CRAFT, SHOP_GEAR, STASH_SIZE } from '../sim/gearsources.js';
import { itemName } from '../sim/items.js';
import { CUBES, CUBE_CRAFT, cubeCount } from '../sim/potentials.js'; // (14 Dec) cubes at the forge

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const SLOT_WORD = { weapon: 'Weapon', helm: 'Helm', chest: 'Chest', boots: 'Boots', ring: 'Ring' };

/**
 * Draw the tab into `root`. `send(cmd)` runs a command; `cell(item)` makes an item's square with its tooltip (the gear
 * window's own, so pieces look the same everywhere).
 */
export function renderForge(root, world, send, cell) {
  const p = world.player, town = world.inTown ? world.inTown(p) : !!(world.map && world.map.safe);
  root.innerHTML = '';
  const section = (title, note) => {
    const s = document.createElement('section');
    s.className = 'fg-sec';
    s.innerHTML = `<h3>${esc(title)}</h3>${note ? `<p class="fg-note">${note}</p>` : ''}`;
    root.appendChild(s);
    return s;
  };
  const slotButtons = (onClick, why) => {
    const row = document.createElement('div');
    row.className = 'fg-slots';
    for (const slot of GEAR_SLOTS) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'ghost tiny';
      b.textContent = SLOT_WORD[slot];
      b.disabled = !!why;
      if (why) b.title = why;
      b.addEventListener('click', () => onClick(slot));
      row.appendChild(b);
    }
    return row;
  };

  // ---- crafting
  const craft = section('Craft', `A piece of the slot you choose, from its tier's Ore (enemies in its area drop it; scrapping its pieces gives it back) and gold. A tier opens once its boss has fallen to you.`);
  for (const tier of ORE_TIERS) {
    const set = GEAR_SETS[tier], open = !!(p.tiersOpen && p.tiersOpen[tier]);
    const have = (p.misc && p.misc[oreId(tier)]) || 0, gold = CRAFT.gold(tier);
    if (!open && have === 0 && p.level + 10 < tier) continue; // tiers far ahead stay out of the way
    const row = document.createElement('div');
    row.className = 'fg-row' + (open ? '' : ' shut');
    const why = !open ? 'Beat this tier\'s boss first' : have < CRAFT.ore ? `Needs ${CRAFT.ore} ${set.name} Ore` : p.gold < gold ? `Needs ${gold.toLocaleString()} gold` : '';
    row.innerHTML = `<div class="fg-what"><b>${esc(set.name)}</b> <span class="fg-lv">level ${tier}</span><div class="fg-cost">${open ? '' : 'Beat its boss to open · '}${set.name} Ore <b class="${have >= CRAFT.ore ? 'ok' : ''}">${have}</b> / ${CRAFT.ore} · ${gold.toLocaleString()} gold</div></div>`;
    row.appendChild(slotButtons((slot) => send({ type: 'craftGear', tier, slot }), why));
    craft.appendChild(row);
  }

  // ---- (14 Dec) cubes: hard to make (Ko Ko); the cubes past Mythic come only from the weekly bosses
  {
    const coinsNow = (p.misc && p.misc.coin) || 0, P = CUBE_CRAFT.prism, W = CUBE_CRAFT.wishglass;
    const cubes = section('Cubes', `Cubes roll a piece's Potential (the Potential tab). You have ${Object.keys(CUBES).map((id) => `<b>${cubeCount(p, id)}</b> ${esc(CUBES[id].name)}`).join(' · ')}. Starlit and Aeon Prisms are never made: only the weekly bosses give them.`);
    for (const tier of ORE_TIERS.filter((t) => t >= P.oreFrom)) {
      const set = GEAR_SETS[tier], have = (p.misc && p.misc[oreId(tier)]) || 0;
      if (have === 0 && p.level + 10 < tier) continue;
      const why = have < P.ore ? `Needs ${P.ore} ${set.name} Ore` : coinsNow < P.coins ? `Needs ${P.coins} Boss Coins` : p.gold < P.gold ? `Needs ${P.gold.toLocaleString()} gold` : '';
      const row = document.createElement('div');
      row.className = 'fg-row';
      row.innerHTML = `<div class="fg-what"><b>${esc(CUBES.prism.name)}</b> <span class="fg-lv">reaches ${'Epic'}</span><div class="fg-cost">${set.name} Ore <b class="${have >= P.ore ? 'ok' : ''}">${have}</b> / ${P.ore} · ${P.coins} Boss Coins · ${P.gold.toLocaleString()} gold</div></div>`;
      const b = document.createElement('button'); b.type = 'button'; b.className = 'ghost tiny'; b.textContent = 'Make'; b.disabled = !!why; if (why) b.title = why;
      b.addEventListener('click', () => send({ type: 'craftCube', id: 'prism', tier }));
      row.appendChild(b); cubes.appendChild(row);
    }
    {
      const have = cubeCount(p, 'prism');
      const why = have < W.prisms ? `Needs ${W.prisms} ${CUBES.prism.name}s` : coinsNow < W.coins ? `Needs ${W.coins} Boss Coins` : p.gold < W.gold ? `Needs ${W.gold.toLocaleString()} gold` : '';
      const row = document.createElement('div');
      row.className = 'fg-row';
      row.innerHTML = `<div class="fg-what"><b>${esc(CUBES.wishglass.name)}</b> <span class="fg-lv">reaches Mythic</span><div class="fg-cost">${esc(CUBES.prism.name)} <b class="${have >= W.prisms ? 'ok' : ''}">${have}</b> / ${W.prisms} · ${W.coins} Boss Coins · ${W.gold.toLocaleString()} gold</div></div>`;
      const b = document.createElement('button'); b.type = 'button'; b.className = 'ghost tiny'; b.textContent = 'Make'; b.disabled = !!why; if (why) b.title = why;
      b.addEventListener('click', () => send({ type: 'craftCube', id: 'wishglass' }));
      row.appendChild(b); cubes.appendChild(row);
    }
  }

  // ---- the Boss Coin shop
  const coins = (p.misc && p.misc.coin) || 0;
  const shop = section('Boss Coin shop', `The Deep's and Caelum's sets, for Boss Coins from the Boss Hall (Hard pays more) and from the Deep's and Caelum's bosses. You have <b>${coins}</b>.`);
  for (const [t, cost] of Object.entries(SHOP_GEAR)) {
    const tier = Number(t), set = GEAR_SETS[tier];
    const why = p.level < tier - 10 ? `For level ${tier - 10} and up` : coins < cost ? `Needs ${cost} Boss Coins` : '';
    const row = document.createElement('div');
    row.className = 'fg-row' + (why && p.level < tier - 10 ? ' shut' : '');
    row.innerHTML = `<div class="fg-what"><b>${esc(set.name)}</b> <span class="fg-lv">level ${tier}</span><div class="fg-cost">${cost} Boss Coins</div></div>`;
    row.appendChild(slotButtons((slot) => send({ type: 'buyGear', tier, slot }), why));
    shop.appendChild(row);
  }

  // ---- the account's storage
  const stash = (p.stash && p.stash.items) || [];
  const st = section(`Storage · ${stash.length} of ${STASH_SIZE}`, town ? 'Shared by all your heroes on this account: put a piece in here, take it out with another. Click a piece to move it.' : 'Shared by all your heroes on this account. It opens in a town.');
  const grid = (items, cmd, label) => {
    const g = document.createElement('div');
    g.className = 'fg-grid';
    g.setAttribute('aria-label', label);
    items.forEach((it, i) => {
      if (!it || !GEAR_SLOTS.includes(it.slot)) return;
      const c = cell(it);
      c.classList.add('fg-cell');
      c.title = `${itemName(it)}: ${town ? (cmd === 'stashPut' ? 'put in storage' : 'take out') : 'in a town'}`;
      if (town && !it.locked) { c.style.cursor = 'pointer'; c.addEventListener('click', () => send({ type: cmd, index: i })); }
      g.appendChild(c);
    });
    if (!g.children.length) g.innerHTML = `<p class="fg-note">${cmd === 'stashPut' ? 'No pieces in your bag.' : 'Nothing stored yet.'}</p>`;
    return g;
  };
  const h1 = document.createElement('h4'); h1.textContent = 'In storage'; st.appendChild(h1);
  st.appendChild(grid(stash, 'stashTake', 'In storage'));
  const h2 = document.createElement('h4'); h2.textContent = 'In your bag'; st.appendChild(h2);
  st.appendChild(grid(p.bag || [], 'stashPut', 'In your bag'));
}
