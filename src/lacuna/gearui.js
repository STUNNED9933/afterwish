// (1.1) Lacuna's gear screen (I): what you wear, your bag, and the anvil (salvage into ash shards; reroll an affix
// or add a star with them). Plain DOM; the page hands it the gear and is told when it changes.
// (1.5) With the first world's conveniences: a green arrow on every upgrade (judged for your path: arrows are worth
// nothing to a Berserker), "Wear every upgrade", wearing an upgrade as it drops, auto-salvaging new finds up to a
// grade, locks, sorting, and every line compared with what you wear.
import { GEAR_SLOTS, GEAR_SLOT_NAMES, GRADES, gradeOf, itemLines, itemName, itemMods, salvageValue, rerollCost, starCost, reroll, addStar, MAX_STARS, UNIQUE, UNIQUES, gearMods } from './loot.js';
import { STAT_TEXT } from './tree.js';

export const BAG_MOST = 80;
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// ---- (1.5) what a piece is worth to you: offence counts most, defence next, the rest a little; what your path cannot
// use counts nothing; a drawback counts against
const OFFENCE = new Set(['dmg', 'melee', 'proj', 'crit', 'critMult', 'aspd', 'cdr', 'air', 'area', 'bloodDmg', 'stillDmg', 'pierce', 'fork', 'bounce']);
const DEFENCE = new Set(['hp', 'armour', 'leech', 'life', 'mana', 'regen']);
const NOT_FOR = { warrior: new Set(['proj', 'pierce', 'pour', 'stillDmg', 'fork', 'bounce', 'rollFar', 'markLen']), archer: new Set(['melee', 'bloodDmg', 'whirlCost', 'oathLeech', 'skyStun', 'cleaveArc']), novice: new Set([]) };
export function itemValue(it, cls = 'warrior') {
  if (!it) return 0;
  const skip = NOT_FOR[cls] || NOT_FOR.novice;
  let v = 0;
  for (const [s, x] of Object.entries(itemMods(it).mods)) {
    if (skip.has(s)) continue;
    const w = OFFENCE.has(s) ? 1.3 : DEFENCE.has(s) ? 1 : 0.6;
    v += x * w * (s === 'fork' || s === 'bounce' || s === 'kicks' ? 0.12 : 1); // (a whole extra arrow is a step, not 100%)
  }
  return v + (it.r === UNIQUE ? 0.05 : 0);
}
/** Is `it` (in the bag) better for you than what you wear in its slot, and can you wear it? */
export function isUpgrade(it, worn, level, cls) {
  if (!it || it.ilvl > level) return false;
  const cur = worn[it.slot];
  return !cur || itemValue(it, cls) > itemValue(cur, cls) + 1e-6;
}
/** The best upgrade for each slot in the bag: { slot: item }. */
export function bestUpgrades(g, level, cls) {
  const out = {};
  for (const it of g.bag) {
    if (!isUpgrade(it, g.worn, level, cls)) continue;
    if (!out[it.slot] || itemValue(it, cls) > itemValue(out[it.slot], cls)) out[it.slot] = it;
  }
  return out;
}
/** Wear it (what was worn goes to the bag). */
export function wear(g, it) {
  const was = g.worn[it.slot];
  g.bag = g.bag.filter((i) => i.id !== it.id);
  if (was) g.bag.push(was);
  g.worn[it.slot] = it;
}
/** May this be salvaged by a bulk button or by auto-salvage? Never a locked piece, a unique, a starred one, or an upgrade. */
export const bulkable = (it, g, level, cls) => !it.locked && it.r !== UNIQUE && !(it.stars > 0) && !isUpgrade(it, g.worn, level, cls);

// a small drawing for each slot (the tile shows it, coloured by grade)
const GLYPH = {
  weapon: '<path d="M20.5 2.5 L21.5 3.5 L10.5 15.5 L8.5 13.5 Z M5 12.5 L6.5 11 L13 17.5 L11.5 19 Z M7.5 15.5 L8.5 16.5 L4.5 20.5 Q3 21.5 2.5 21 Q2 20.5 3.5 19 Z" />',
  helm: '<path d="M4 15 Q4 5 12 5 Q20 5 20 15 L17 15 L17 12 L7 12 L7 15 Z" />',
  chest: '<path d="M7 4 L10 6 L14 6 L17 4 L21 8 L18 11 L18 20 L6 20 L6 11 L3 8 Z" />',
  boots: '<path d="M7 4 L12 4 L12 14 L19 16 L19 20 L6 20 Z" />',
  charm: '<path d="M12 3 L15 9 L21 10 L16.5 14.5 L18 21 L12 17.5 L6 21 L7.5 14.5 L3 10 L9 9 Z" />',
};
const glyph = (slot) => `<svg viewBox="0 0 24 24" aria-hidden="true">${GLYPH[slot] || GLYPH.charm}</svg>`;

/** What changes, stat by stat, if `it` is worn instead of `worn` (for your path). */
function diffLines(it, worn, cls) {
  const a = itemMods(it).mods, b = worn ? itemMods(worn).mods : {};
  const skip = NOT_FOR[cls] || NOT_FOR.novice;
  const rows = [];
  for (const s of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const d = Math.round(((a[s] || 0) - (b[s] || 0)) * 1000) / 1000;
    if (!d || !STAT_TEXT[s]) continue;
    const text = STAT_TEXT[s](Math.abs(d) >= 1 ? Math.round(d) : d).replace(/^\+?-/, '−');
    rows.push(`<li class="${d > 0 ? 'up' : 'down'}${skip.has(s) ? ' moot' : ''}">${d > 0 ? '▲' : '▼'} ${esc(text.replace(/^\+/, ''))}${skip.has(s) ? ' <small>(not for your path)</small>' : ''}</li>`);
  }
  return rows.join('');
}

/** An item's card (for the tooltip and the selected pane). */
export function itemCard(it, level, worn = null, cls = 'warrior') {
  const g = gradeOf(it);
  const stars = it.stars ? ` <span class="gstars">${'★'.repeat(it.stars)}</span>` : '';
  const lines = itemLines(it).map((l) => `<li class="${l.kind}">${esc(l.text)}</li>`).join('');
  const lore = it.r === UNIQUE ? `<p class="glore">${esc(UNIQUES[it.u].lore)}</p>` : '';
  const need = it.ilvl > level ? `<p class="gneed">Needs level ${it.ilvl}</p>` : '';
  let cmp = '';
  if (worn !== false && (!worn || worn.id !== it.id)) {
    const rows = diffLines(it, worn, cls);
    const d = itemValue(it, cls) - itemValue(worn, cls);
    cmp = `<div class="gcmp ${d > 1e-6 ? 'up' : 'down'}"><b>${!worn ? 'Nothing worn there: an upgrade' : d > 1e-6 ? 'An upgrade' : 'Not an upgrade'}</b>${worn ? ` <small>on ${esc(itemName(worn))}</small>` : ''}<ul>${rows}</ul></div>`;
  }
  return `<div class="gcard" style="--g:${g.color}"><b>${esc(itemName(it))}${stars}${it.locked ? ' <span class="glock">🔒</span>' : ''}</b><small>${g.name} ${GEAR_SLOT_NAMES[it.slot].toLowerCase()} · item level ${it.ilvl}</small><ul>${lines}</ul>${lore}${need}${cmp}</div>`;
}

export class GearUI {
  /** gear: { worn, bag, shards, auto }; opts: { level(), cls(), rng, changed(), toast(t, s) } */
  constructor(root, opts) {
    this.root = root;
    this.o = opts;
    this.sel = null; // an item id
    this.open = false;
    root.addEventListener('click', (e) => this.click(e));
    root.addEventListener('change', (e) => this.change(e));
    root.addEventListener('mouseover', (e) => this.hover(e));
    root.addEventListener('mouseout', (e) => { if (e.target.closest('[data-id]')) this.root.querySelector('.gtip').classList.add('hidden'); });
    root.addEventListener('mousemove', (e) => { const t = this.root.querySelector('.gtip'); if (t) { t.style.left = `${Math.min(innerWidth - 320, e.clientX + 16)}px`; t.style.top = `${Math.min(innerHeight - 320, e.clientY + 12)}px`; } });
  }

  get gear() { const g = this.o.gear(); g.auto = g.auto || { wear: true, salvage: 0, sort: 'grade' }; return g; }
  get cls() { return (this.o.cls && this.o.cls()) || 'warrior'; }
  find(id) { const g = this.gear; return g.bag.find((i) => i.id === id) || Object.values(g.worn).find((i) => i && i.id === id) || null; }

  draw() {
    const g = this.gear, L = this.o.level(), cls = this.cls, A = g.auto;
    const ups = bestUpgrades(g, L, cls);
    const tile = (it, where) => {
      if (!it) return '';
      const gr = gradeOf(it);
      const up = where === 'bag' && isUpgrade(it, g.worn, L, cls);
      return `<button class="gtile ${this.sel === it.id ? 'sel' : ''} ${it.ilvl > L ? 'high' : ''}" data-id="${it.id}" data-where="${where}" style="--g:${gr.color}" title="">${glyph(it.slot)}${it.stars ? `<i>${it.stars}★</i>` : ''}${it.r === UNIQUE ? '<em>U</em>' : ''}${up ? '<b class="gup" aria-label="an upgrade">▲</b>' : ''}${it.locked ? '<b class="glk">🔒</b>' : ''}</button>`;
    };
    const worn = GEAR_SLOTS.map((s) => `<div class="gslot"><small>${GEAR_SLOT_NAMES[s]}</small>${g.worn[s] ? tile(g.worn[s], 'worn') : `<div class="gtile empty">${glyph(s)}</div>`}</div>`).join('');
    const mods = gearMods(g.worn).mods;
    const sum = Object.entries(mods).filter(([k]) => STAT_TEXT[k]).map(([k, v]) => `<li>${esc(STAT_TEXT[k](Math.abs(v) >= 1 ? Math.round(v) : Math.round(v * 1000) / 1000))}</li>`).join('') || '<li>Nothing worn yet.</li>';
    const sorters = {
      grade: (p, q) => (q.r - p.r) || (q.ilvl - p.ilvl),
      slot: (p, q) => GEAR_SLOTS.indexOf(p.slot) - GEAR_SLOTS.indexOf(q.slot) || (q.r - p.r),
      value: (p, q) => itemValue(q, cls) - itemValue(p, cls),
      new: () => 0,
    };
    const bag = A.sort === 'new' ? g.bag.slice().reverse() : g.bag.slice().sort(sorters[A.sort] || sorters.grade);
    const it = this.sel && this.find(this.sel);
    const nUp = Object.keys(ups).length;
    const bulkN = (below) => g.bag.filter((i) => i.r < below && bulkable(i, g, L, cls)).length;
    let pane = '<p class="ghelp">Click an item to see it, and how it compares with what you wear. A green <b class="gupi">▲</b> marks an upgrade for your path.<br><br>Beasts drop gear now and then; <b>elites</b> (Ash-touched, glowing) always do; <b>rare named beasts</b>, <b>world bosses</b> and the <b>Ash Rift</b> (the circle at the old watchtower) drop the best.</p>';
    if (it) {
      const isWorn = g.worn[it.slot] && g.worn[it.slot].id === it.id;
      const rr = it.r !== UNIQUE && (it.aff || []).length ? it.aff.map(([s], k) => `<button data-act="reroll" data-k="${k}" ${g.shards < rerollCost(it) ? 'disabled' : ''}>Reroll "${esc(STAT_TEXT[s] ? STAT_TEXT[s](0).replace(/^[+-]?0%\s*/, '') : s)}" (${rerollCost(it)})</button>`).join('') : '';
      pane = itemCard(it, L, isWorn ? false : g.worn[it.slot] || null, cls) + `<div class="gacts">
        ${isWorn ? '<button data-act="off">Take off</button>' : `<button data-act="wear" class="primary" ${it.ilvl > L ? 'disabled' : ''}>Wear</button>`}
        <button data-act="lock">${it.locked ? 'Unlock' : 'Lock (never salvaged)'}</button>
        ${isWorn ? '' : `<button data-act="salvage" ${it.locked ? 'disabled' : ''}>Salvage (+${salvageValue(it)} shards)</button>`}
        <button data-act="star" ${(it.stars || 0) >= MAX_STARS || g.shards < starCost(it) ? 'disabled' : ''}>${(it.stars || 0) >= MAX_STARS ? 'Five stars' : `Add a star (${starCost(it)})`}</button>
        ${rr}</div>`;
    }
    const opt = (v, l, cur) => `<option value="${v}" ${String(cur) === String(v) ? 'selected' : ''}>${l}</option>`;
    this.root.innerHTML = `<div class="jcard gearcard">
      <div class="jhead"><b>Gear</b><span class="jkeys"><span class="gshards">◆ ${g.shards} ash shards</span> · <kbd>Tab</kbd> to close</span></div>
      <div class="gcols">
        <div><h4>Worn</h4><div class="gworn">${worn}</div><h4>All together</h4><ul class="gsum">${sum}</ul></div>
        <div><h4>Bag (${g.bag.length}/${BAG_MOST}) <select data-set="sort" class="gsel">${opt('grade', 'by grade', A.sort)}${opt('slot', 'by slot', A.sort)}${opt('value', 'best for you', A.sort)}${opt('new', 'newest', A.sort)}</select></h4>
          <div class="gbag">${bag.map((i) => tile(i, 'bag')).join('') || '<p class="ghelp">Empty.</p>'}</div>
          <div class="gbulk"><button data-act="wearall" class="primary" ${nUp ? '' : 'disabled'}>${nUp ? `Wear every upgrade (${nUp})` : 'No upgrades to wear'}</button>
            <button data-act="bulk" data-r="1" ${bulkN(1) ? '' : 'disabled'}>Salvage Common (${bulkN(1)})</button><button data-act="bulk" data-r="2" ${bulkN(2) ? '' : 'disabled'}>… and Uncommon (${bulkN(2)})</button><button data-act="bulk" data-r="3" ${bulkN(3) ? '' : 'disabled'}>… and Rare (${bulkN(3)})</button></div>
          <p class="ghelp small">Salvaging never takes a locked, starred or unique piece, or an upgrade.</p>
          <div class="gauto"><label><input type="checkbox" data-set="wear" ${A.wear ? 'checked' : ''}> Wear upgrades as they drop</label>
            <label>Auto-salvage new finds: <select data-set="salvage" class="gsel">${opt(0, 'off', A.salvage)}${[1, 2, 3, 4].map((r) => opt(r, `${GRADES[r - 1].name}${r > 1 ? ' and below' : ' only'}`, A.salvage)).join('')}</select></label></div></div>
        <div class="gpane">${pane}</div>
      </div><div class="gtip hidden"></div></div>`;
  }

  hover(e) {
    const el = e.target.closest('[data-id]');
    if (!el) return;
    const it = this.find(el.dataset.id), t = this.root.querySelector('.gtip');
    if (!it) return;
    const g = this.gear;
    const isWorn = g.worn[it.slot] && g.worn[it.slot].id === it.id;
    t.innerHTML = itemCard(it, this.o.level(), isWorn ? false : g.worn[it.slot] || null, this.cls);
    t.classList.remove('hidden');
  }

  change(e) {
    const k = e.target.dataset && e.target.dataset.set;
    if (!k) return;
    const A = this.gear.auto;
    if (k === 'wear') A.wear = !!e.target.checked;
    else if (k === 'salvage') A.salvage = +e.target.value || 0;
    else if (k === 'sort') A.sort = e.target.value;
    this.o.changed();
    this.draw();
  }

  click(e) {
    const tile = e.target.closest('[data-id]');
    if (tile) {
      // (1.5) as in the first world: Shift-click salvages, a double click wears
      const id = tile.dataset.id, t = this.find(id), g = this.gear;
      if (e.shiftKey && t && tile.dataset.where === 'bag' && !t.locked) { g.bag = g.bag.filter((i) => i.id !== id); g.shards += salvageValue(t); this.sel = null; this.o.changed(); this.draw(); return; }
      if (e.detail === 2 && t && tile.dataset.where === 'bag' && t.ilvl <= this.o.level()) { wear(g, t); this.o.changed(); this.draw(); return; }
      this.sel = id; this.draw(); return;
    }
    const b = e.target.closest('[data-act]');
    if (!b || b.disabled) return;
    const g = this.gear, it = this.sel && this.find(this.sel), act = b.dataset.act, L = this.o.level(), cls = this.cls;
    if (act === 'bulk') {
      const below = +b.dataset.r;
      const go = g.bag.filter((i) => i.r < below && bulkable(i, g, L, cls));
      if (!go.length) return;
      const got = go.reduce((a, i) => a + salvageValue(i), 0);
      g.bag = g.bag.filter((i) => !go.includes(i));
      g.shards += got;
      this.o.toast('Salvaged', `${go.length} item${go.length > 1 ? 's' : ''} · +${got} ash shards`);
    } else if (act === 'wearall') {
      const ups = Object.values(bestUpgrades(g, L, cls));
      for (const u of ups) wear(g, u);
      if (ups.length) this.o.toast('Upgrades worn', ups.map((u) => itemName(u)).join(' · '));
    } else if (!it) return;
    else if (act === 'wear') {
      if (it.ilvl > L) return;
      wear(g, it);
    } else if (act === 'off') {
      if (g.bag.length >= BAG_MOST) return this.o.toast('Your bag is full', 'Salvage something first');
      delete g.worn[it.slot];
      g.bag.push(it);
    } else if (act === 'lock') {
      it.locked = !it.locked;
    } else if (act === 'salvage') {
      if (it.locked) return;
      g.bag = g.bag.filter((i) => i.id !== it.id);
      g.shards += salvageValue(it);
      this.sel = null;
    } else if (act === 'star') {
      const up = addStar(it);
      if (!up || g.shards < starCost(it)) return;
      g.shards -= starCost(it);
      if (it.locked) up.locked = true;
      this.replace(it, up);
    } else if (act === 'reroll') {
      const nu = reroll(this.o.rng, it, +b.dataset.k);
      if (!nu || g.shards < rerollCost(it)) return;
      g.shards -= rerollCost(it);
      if (it.locked) nu.locked = true;
      this.replace(it, nu);
    }
    this.o.changed();
    this.draw();
  }

  replace(old, nu) {
    const g = this.gear;
    if (g.worn[old.slot] && g.worn[old.slot].id === old.id) g.worn[old.slot] = nu;
    else g.bag = g.bag.map((i) => (i.id === old.id ? nu : i));
  }
}
