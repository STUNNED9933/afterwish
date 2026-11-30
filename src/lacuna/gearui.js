// (1.1) Lacuna's gear screen (I): what you wear, your bag, and the anvil (salvage into ash shards; reroll an affix
// or add a star with them). Plain DOM; the page hands it the gear and is told when it changes.
// (1.5) With the first world's conveniences: a green arrow on every upgrade (judged for your path: arrows are worth
// nothing to a Berserker), "Wear every upgrade", wearing an upgrade as it drops, auto-salvaging new finds up to a
// grade, locks, sorting, and every line compared with what you wear.
import { GEAR_SLOTS, GEAR_SLOT_NAMES, GRADES, gradeOf, itemLines, itemName, itemMods, salvageValue, rerollCost, starCost, reroll, addStar, MAX_STARS, UNIQUE, UNIQUES, gearMods, BASES } from './loot.js';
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
/**
 * (1.5.1) A drawing for each slot and each of its four bases (a better base looks it), in its rarity's colour; the
 * darker lines are its detail. Named pieces (uniques) get a small star.
 */
const D = 'fill="rgba(10,14,24,0.55)"', S = 'stroke="rgba(10,14,24,0.6)" stroke-width="1.1" fill="none" stroke-linecap="round"';
const TIERS = {
  weapon: [
    // a notched blade: short, chipped
    `<path d="M15 3 L18 4 L9 15 L7 13 Z" /><path d="M5 14 L10 19 L8.5 20.5 L3.5 15.5 Z" /><path d="M6.5 18 L3 21.5 L2.5 21 L6 17.5 Z" /><path ${D} d="M13.4 7 L14.6 7.6 L13.8 8.3 Z" />`,
    // a ridge sword: long, a real crossguard
    `<path d="M20 2.5 L21.5 4 L10.5 15 L9 13.5 Z" /><path d="M5 12 L7 10 L14 17 L12 19 Z" /><path d="M8.3 16.2 L3.8 20.7 Q3 21.4 2.6 21 Q2.2 20.6 2.9 19.8 L7.4 15.3 Z" /><path ${S} d="M19.6 4 L11 12.6" />`,
    // a greatsword: broad and heavy
    `<path d="M21.5 2 L22 4.5 L11.5 15.5 L8.5 12.5 L19.5 2 Z" /><path d="M4 11 L6.5 8.5 L15.5 17.5 L13 20 Z" /><path d="M8.8 16.6 L4 21.4 Q3 22.2 2.4 21.6 Q1.8 21 2.6 20 L7.4 15.2 Z" /><path ${S} d="M20.5 3.5 L10.5 13.5" /><circle ${D} cx="10" cy="14" r="1.1" />`,
    // the ash-tempered edge: curved, with a glow at its tip
    `<path d="M21 2.5 Q18 9 10.5 15.5 L8.5 13.5 Q15 7 21 2.5 Z" /><path d="M5 12 L7 10 L14 17 L12 19 Z" /><path d="M8.3 16.2 L3.8 20.7 Q3 21.4 2.6 21 Q2.2 20.6 2.9 19.8 L7.4 15.3 Z" /><path ${D} d="M19.5 4.5 Q18 7 16.5 8 Q18.5 7.6 20.2 5.2 Z" />`,
  ],
  helm: [
    `<path d="M5 14 Q5 6 12 6 Q19 6 19 14 Z" /><path d="M3 14.5 L21 14.5 L20 16.5 L4 16.5 Z" /><path ${S} d="M12 6.5 L12 13.5" />`,
    `<path d="M5 15 Q5 5 12 5 Q19 5 19 15 L16.5 15 L16.5 12 L13 12 L13 18 L11 18 L11 12 L7.5 12 L7.5 15 Z" /><path ${S} d="M5.6 9.5 Q12 7 18.4 9.5" />`,
    `<path d="M12 3 Q20 5 19.5 14 Q19 20 12 21 Q5 20 4.5 14 Q4 5 12 3 Z" /><path ${D} d="M8 11 Q12 8.5 16 11 L15.5 16 Q12 18 8.5 16 Z" />`,
    `<path d="M4.5 15 Q4.5 5 12 4.5 Q19.5 5 19.5 15 L19.5 17.5 L4.5 17.5 Z" /><path d="M11 1.5 L13 1.5 L13.5 5 L10.5 5 Z" /><path ${D} d="M7 11 L17 11 L17 12.4 L7 12.4 Z M7 13.8 L17 13.8 L17 15 L7 15 Z" />`,
  ],
  chest: [
    `<path d="M8 4 L10.5 6 L13.5 6 L16 4 L20 7.5 L17.5 10 L17.5 20 L6.5 20 L6.5 10 L4 7.5 Z" /><path ${S} d="M12 6.5 L12 19.5 M7 13 L17 13" />`,
    `<path d="M7 4 L10 6 L14 6 L17 4 L21 8 L18 11 L18 20 L6 20 L6 11 L3 8 Z" /><g ${D}><circle cx="9" cy="10" r="0.8"/><circle cx="12" cy="10" r="0.8"/><circle cx="15" cy="10" r="0.8"/><circle cx="10.5" cy="13" r="0.8"/><circle cx="13.5" cy="13" r="0.8"/><circle cx="9" cy="16" r="0.8"/><circle cx="12" cy="16" r="0.8"/><circle cx="15" cy="16" r="0.8"/></g>`,
    `<path d="M7 4 L10 6 L14 6 L17 4 L21 8 L18 11 L18 20.5 L6 20.5 L6 11 L3 8 Z" /><path ${D} d="M7.5 9.5 L11.4 9.5 L11.4 13.5 L7.5 13.5 Z M12.6 9.5 L16.5 9.5 L16.5 13.5 L12.6 13.5 Z M7.5 14.6 L16.5 14.6 L16.5 16.4 L7.5 16.4 Z" />`,
    `<path d="M2.5 7 Q4 3.5 8 4 L10 6 L14 6 L16 4 Q20 3.5 21.5 7 L19 11.5 L18 21 L6 21 L5 11.5 Z" /><path ${D} d="M12 7.5 L15 11 L12 19 L9 11 Z" /><path ${S} d="M4 8.5 Q6 6.5 8 7 M20 8.5 Q18 6.5 16 7" />`,
  ],
  boots: [
    `<path d="M7.5 5 L12 5 L12 14.5 Q17 15 19 17.5 L19 20 L6.5 20 Z" />`,
    `<path d="M7 4 L12.5 4 L12.5 14 Q18 14.5 20 17 L20 20 L6 20 Z" /><path ${S} d="M8.5 7 L11.5 8 M8.5 9.5 L11.5 10.5 M8.5 12 L11.5 13" /><path ${D} d="M6 18.6 L20 18.6 L20 20 L6 20 Z" />`,
    `<path d="M6.5 2.5 L13 2.5 L13 14 Q18.5 14 20.5 17 L20.5 20.5 L5.5 20.5 Z" /><path ${D} d="M6.5 2.5 L13 2.5 L13 5 L6.5 5 Z M6.2 19 L20.5 19 L20.5 20.5 L5.8 20.5 Z" />`,
    `<path d="M7 4 L12.5 4 L12.5 14 Q18 14.5 20 17 L20 20 L6 20 Z" /><path ${D} d="M7.5 15 Q9 11.5 10.5 13 Q10.5 10 12 8.5 Q12 12 12.3 13.8 Q14 13 14.5 15 Z" />`,
  ],
  charm: [
    `<circle cx="12" cy="13" r="6.5" /><circle ${D} cx="12" cy="13" r="2.2" /><path ${S} d="M12 2 L12 6.5" />`,
    `<path d="M6 7.5 Q4 5 6.5 4 Q8.5 3.5 9 6 L15 12 Q17.5 11.5 18.5 13.5 Q19.5 16 17 16.5 Q18 19 15.5 19.5 Q13.5 19.8 14 17 L8 11 Q5.5 11.5 4.5 9.5 Q4 7.8 6 7.5 Z" />`,
    `<path d="M12 3 L19.5 7.5 L19.5 16.5 L12 21 L4.5 16.5 L4.5 7.5 Z" /><path ${D} d="M12 7 L16 9.5 L16 14.5 L12 17 L8 14.5 L8 9.5 Z" /><circle cx="11" cy="11" r="1.1" fill="rgba(255,255,255,0.45)" />`,
    `<path d="M12 2 L20 12 L12 22 L4 12 Z" /><path ${S} d="M12 7 L12 17 M9 10 L15 14 M15 10 L9 14" />`,
  ],
};
const glyph = (slot, it = null) => {
  const tiers = TIERS[slot];
  const base = it && it.base && BASES[slot] ? Math.max(0, BASES[slot].indexOf(it.base)) : it && it.ilvl ? Math.min(3, Math.floor((it.ilvl - 1) / 15)) : 0;
  const art = it && it.r === UNIQUE ? (tiers ? tiers[3] : GLYPH[slot]) + '<path d="M19 1.5 L20 4 L22.6 4.2 L20.6 5.8 L21.3 8.4 L19 7 L16.7 8.4 L17.4 5.8 L15.4 4.2 L18 4 Z" fill="#ffe27a" />' : tiers ? tiers[base] || tiers[0] : GLYPH[slot] || GLYPH.charm;
  return `<svg viewBox="0 0 24 24" aria-hidden="true">${art}</svg>`;
};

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
      return `<button class="gtile ${this.sel === it.id ? 'sel' : ''} ${it.ilvl > L ? 'high' : ''}" data-id="${it.id}" data-where="${where}" style="--g:${gr.color}" title="">${glyph(it.slot, it)}${it.stars ? `<i>${it.stars}★</i>` : ''}${it.r === UNIQUE ? '<em>U</em>' : ''}${up ? '<b class="gup" aria-label="an upgrade">▲</b>' : ''}${it.locked ? '<b class="glk">🔒</b>' : ''}</button>`;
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
    // (1.5.4) the Named collection: every unique there is, the ones you have ever held shown (with their lore), the
    // rest a question mark and where they come from. Held ones are noted, so salvaging one never takes it off the list.
    g.named = g.named || {};
    for (const i of [...g.bag, ...Object.values(g.worn)]) if (i && i.r === UNIQUE && i.u && !g.named[i.u]) g.named[i.u] = true;
    const all = Object.entries(UNIQUES), got = all.filter(([id]) => g.named[id]).length;
    pane += `<h4 class="gcxh">The Named: ${got} of ${all.length} found</h4><p class="ghelp">Rare drops come from named beasts (violet), world bosses and the Ash Rift's chests; the rest are given at the end of a tale.</p><div class="gcodex">${all.map(([id, U]) => g.named[id]
      ? `<div class="gcx got" style="--g:#ffd24a" title="${esc(U.name)}. ${esc(U.lore)}">${glyph(U.slot, { slot: U.slot, r: UNIQUE, u: id, ilvl: 1 })}<small>${esc(U.name)}</small></div>`
      : `<div class="gcx"><span>?</span><small>${GEAR_SLOT_NAMES[U.slot]} · ${U.tale ? 'a tale' : 'rare drop'}</small></div>`).join('')}</div>`;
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
            <button data-act="bulk" data-r="1" ${bulkN(1) ? '' : 'disabled'}>Salvage ${GRADES[0].name} (${bulkN(1)})</button><button data-act="bulk" data-r="2" ${bulkN(2) ? '' : 'disabled'}>… and ${GRADES[1].name} (${bulkN(2)})</button><button data-act="bulk" data-r="3" ${bulkN(3) ? '' : 'disabled'}>… and ${GRADES[2].name} (${bulkN(3)})</button></div>
          <p class="ghelp small">Salvaging never takes a locked, starred or Named piece, or an upgrade.</p>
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
