// (2.62.0) The shop window. Ko Ko, 26 December 2026: "Shop NPCs should have different UI, with options to buy and sell."
// Two halves side by side: what the shop has on the left, what you have on the right. Pick a thing, say how many, press the
// one button under that half. A double-click (or a right-click) takes one straight away. Used by every potion shop, the
// Bookseller and the Trophy Trader (main.js opens it from the person; sim/shopkeep.js does the selling).
import { USE, BREW_IDS, HP_SIZES, MP_SIZES, potionPrice, useCount, useRoom, useSays } from '../sim/consumables.js';
import { MISC, RARITIES, SLOT_NAMES, itemName, formatStat } from '../sim/items.js';
import { ORE_TIERS, oreId, TROPHY, SHOP_GEAR } from '../sim/gearsources.js';
import { GEAR_SETS, GEAR_SLOTS, tierFor } from '../sim/gear.js';
import { merchantPiece, merchantPrice } from '../sim/merchant.js';
import { ETERNAL } from '../sim/eternal.js';
import { ODDS } from '../sim/oddments.js';
import { TAB_LEVEL } from '../sim/skilltree.js';
import { SHOP, gearPrice, usePrice, miscPrice } from '../sim/shopkeep.js';
import { CONFIG } from '../config.js';
import { goodImg } from './goods.js';
import { gearIcon } from './hud.js';
import { setGearWearer, itemTooltip, lvBadge, flameStarsHtml, isUpgrade } from './inventory.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const num = (n) => Math.floor(Number(n || 0)).toLocaleString('en-US');
const SLOT_WORD = { weapon: 'Weapon', helm: 'Helm', chest: 'Armor', boots: 'Boots', ring: 'Ring' };
const coin = (pic, n, short, name) => `<span class="sh-cost${short ? ' short' : ''}" title="${esc(name)}">${goodImg(pic, 'small')}<b>${num(n)}</b></span>`;

/** (2.108.0) The travelling merchant's wares, each with what it does in plain words. */
export const WARES = {
  sigil: { name: () => 'Lucky Star', brief: "+50% drops for 30 min", says: 'Use it and everything you beat drops 50% more loot for 30 minutes. It waits in your bag until you want it, and the time stops in towns.', have: (p) => (p.misc || {}).sigil || 0 },
  sand: { name: (n) => `${n} Recasting Sand`, brief: "Rolls flames again", says: 'Take it to the Anvil to roll the flames on a piece of gear again. Higher level gear needs more of it.', have: (p) => (p.misc || {}).sand || 0 },
  keys: { name: (n) => `${n} Warden keys`, brief: "Open Warden's Caches", says: "One key opens one Warden's Cache at Bram's forge in Haven. Each cache holds a piece of gear, Epic or better.", have: (p) => p.keys || 0 },
  dust: { name: (n) => `${n} Wishdust`, brief: "To trade with Crake", says: 'Crake in Haven takes it for Recasting Sand, Lucky Stars and more.', have: (p) => p.dust || 0 },
  glass: { name: () => 'Unwishing Glass', brief: "Summit Stats back", says: 'Use it to get every Summit Stat point back and spend them again, for no gold.', have: (p) => (p.misc || {}).glass || 0 },
};
const shelf = new Map(); // his pieces as last worked out, so a piece looked at stays the same object
const onShelf = (mc, i, me) => { const k = `${mc.seed}:${i}:${me.cls}:${tierFor(me.level)}`; if (!shelf.has(k)) { if (shelf.size > 60) shelf.clear(); shelf.set(k, merchantPiece(mc, i, me)); } return shelf.get(k); };
/** What a piece gives, in one line. */
const statLine = (it) => Object.entries(it.stats || {}).slice(0, 7).map(([k, v]) => formatStat(k, v)).join(', ');

/** The tabs a shopkeeper has, and what is in each. */
export function shopTabs(world, npc) {
  const p = world.player, m = p.misc || {}, full = p.bag.length >= world.bagSize(p);
  const gold = (n) => [{ pic: 'gold', name: 'Gold', n, have: p.gold }];
  if (npc.provisioner) {
    const sold = (sizes) => sizes.filter((id) => USE[id].level <= p.level).slice(-2);
    const herb = useCount(p, 'herb');
    return [
      { id: 'buy', name: 'Potions', goods: [...sold(HP_SIZES), ...sold(MP_SIZES)].map((id) => {
        const price = potionPrice(id), room = useRoom(p, id);
        return { key: id, pic: id, name: USE[id].name, says: useSays(id), have: useCount(p, id), cost: gold(price), many: true, max: Math.min(room, Math.floor(p.gold / price)), why: room <= 0 ? 'Your Use tab is full' : '', verb: 'Buy', cmd: (n) => ({ type: 'useBuy', id, n }) };
      }) },
      { id: 'brew', name: 'Brew', goods: BREW_IDS.map((id) => {
        const R = USE[id].brew;
        return { key: id, pic: id, name: USE[id].name, says: useSays(id), have: useCount(p, id), cost: [{ pic: 'herb', name: 'Wishbloom', n: R.herb, have: herb }], many: true, max: Math.floor(herb / R.herb), why: p.level < R.level ? `From level ${R.level}` : '', verb: 'Brew', cmd: (n) => ({ type: 'useBrew', kind: id, n }) };
      }), note: 'Wishbloom comes from meteors, shrines and Breaches seen through to the end.' },
    ];
  }
  if (npc.bookseller) {
    const B = CONFIG.MASTERY_BOOK, tree = (world.tree ? world.tree() : null) || [];
    return [['j3', '3rd Job'], ['j4', '4th Job']].map(([tab, name]) => ({ id: tab, name, goods: tree.filter((t) => t.book && t.tab === tab).map((t) => {
      const nm = t.name || (world.kit[t.slot] && world.kit[t.slot].name) || String(t.slot).toUpperCase(), have = !!(p.books && p.books[t.id]);
      return { key: t.id, pic: 'book', name: nm, says: `Its top level goes from ${t.max} to ${t.max + B.levels}, and the ${B.levels} points come with it.`, cost: gold(B.price[tab] || 0), done: have ? 'Read' : '', why: p.level < TAB_LEVEL[tab] ? `From level ${TAB_LEVEL[tab]}` : '', verb: 'Buy and read', cmd: () => ({ type: 'buyBook', id: t.id }) };
    }), note: 'Choose a subclass at level 30 to see its books.', noteEmpty: true }));
  }
  if (npc.merchant) { // (2.64.0) the travelling merchant's wares, one of each for everyone
    const mc = world.merchant, me = npc.me, wait = p.merchantCd > 0 && p.merchantId !== (mc && mc.id) && mc && mc.id != null;
    const me2 = { level: p.level, cls: world.cls };
    return [{ id: 'wares', name: 'Wares', goods: ((mc && mc.stock) || []).map((s, i) => {
      const gone = !!(s.sold || (s.bought && s.bought[me])), item = s.kind === 'gear' ? onShelf(mc, i, me2) : null, price = merchantPrice(mc, i, me2), G = WARES[s.kind] || {};
      const better = item && isUpgrade(world, item);
      return { key: String(i), item, pic: s.kind, name: item ? itemName(item) : G.name(s.n), color: item ? RARITIES[item.rarity].color : '', better, says: item ? '' : G.says, have: item ? null : G.have ? G.have(p) : null,
        cost: [...(price.gold ? [{ pic: 'gold', name: 'Gold', n: price.gold, have: p.gold }] : []), ...(price.tickets ? [{ pic: 'tickets', name: 'Shards', n: price.tickets, have: p.tickets }] : [])],
        left: item ? '' : G.brief, stars: item ? `${better ? '<b>Better than yours</b>' : ''}${flameStarsHtml(item, true)}` : '', done: gone ? 'Sold' : '', why: wait ? 'Bought from another' : item && full ? 'Your bag is full' : s.kind === 'glass' && p.level < 101 ? 'From level 101' : '', verb: 'Buy', cmd: () => ({ type: 'buyMerchant', i }) };
    }), note: wait ? `You bought from another merchant not long ago. You can buy from this one in ${Math.ceil(p.merchantCd / 60)} min.` : '' }];
  }
  if (npc.trader) {
    const left = GEAR_SLOTS.filter((s) => !world.eternalAt(s));
    const odd = (cur, name) => ODDS.filter((o) => o.cur === cur).map((o) => {
      const n = world.oddLeft(o.id);
      return { key: o.id, pic: o.pic || o.id, name: o.name, says: o.says, left: o.glow ? '' : `${n} left this week`, cost: [{ pic: cur, name, n: o.cost, have: p[cur] }], done: n <= 0 ? (o.glow ? 'Yours' : 'No more this week') : '', verb: 'Trade', cmd: () => ({ type: 'oddTrade', id: o.id }) };
    });
    return [
      { id: 'fragment', name: 'Immortal Fragments', pic: 'fragment', have: m.fragment, note: 'From the daily and weekly bosses of the Boss Hall.', goods: TROPHY.map((T) => ({ key: T.id, pic: T.pic, name: T.name, says: T.says, cost: [{ pic: 'fragment', name: 'Immortal Fragments', n: T.cost, have: m.fragment }], slots: T.slot ? GEAR_SLOTS : null, why: p.level < T.level ? `From level ${T.level}` : T.slot && full ? 'Your bag is full' : '', verb: 'Trade', cmd: (n, slot) => ({ type: 'trophyTrade', id: T.id, slot }) })) },
      { id: 'eternalFragment', name: 'Eternal Fragments', pic: 'eternalFragment', have: m.eternalFragment, note: 'From the weekly bosses of the Boss Hall only.', goods: [{ key: 'eternal', pic: 'eternalFragment', name: 'An Eternal piece', says: 'Worn from level 200, and it grows. One for each slot. It can never be lost, scrapped or traded.', cost: [{ pic: 'eternalFragment', name: 'Eternal Fragments', n: ETERNAL.forgeFrags, have: m.eternalFragment }], slots: left, done: left.length ? '' : 'You have all five', verb: 'Trade', cmd: (n, slot) => ({ type: 'forgeEternal', slot }) }] },
      { id: 'coin', name: 'Boss Coins', pic: 'coin', have: m.coin, note: 'From the Boss Hall (Hard pays more), and the bosses of the Deep and Caelum.', goods: Object.entries(SHOP_GEAR).map(([t, cost]) => ({ key: 'g' + t, pic: 'ore' + t, name: `${GEAR_SETS[t].name} gear`, says: `Level ${t}: ${GEAR_SETS[t].area}'s own set.`, cost: [{ pic: 'coin', name: 'Boss Coins', n: cost, have: m.coin }], slots: GEAR_SLOTS, why: p.level < t - 10 ? `From level ${t - 10}` : full ? 'Your bag is full' : '', verb: 'Trade', cmd: (n, slot) => ({ type: 'buyGear', tier: Number(t), slot }) })) },
      { id: 'tickets', name: 'Shards', pic: 'tickets', have: p.tickets, note: 'From the Echo Gauntlet, the World Boss, world events and Wishthieves.', goods: odd('tickets', 'Shards') },
      { id: 'dust', name: 'Wishdust', pic: 'dust', have: p.dust, note: 'From elites, Storied enemies and Wishthieves, and from scrapping Mythic and better gear.', goods: odd('dust', 'Wishdust') },
    ];
  }
  return [];
}

/** What a hero has that a shop buys, by tab. */
export function sellTabs(world, offered = null) {
  const p = world.player;
  const why = (it) => (it.locked ? 'Locked' : offered && offered.has(it.id) ? 'On offer in a trade' : '');
  const gear = p.bag.filter((it) => gearPrice(it) > 0).sort((a, b) => a.rarity - b.rarity || gearPrice(a) - gearPrice(b) /* the least first: that is what is sold */).map((it) => ({ key: it.id, item: it, name: itemName(it), color: RARITIES[it.rarity].color, says: SLOT_NAMES[it.slot] || '', gold: gearPrice(it), why: why(it) }));
  const use = []; for (const s of p.use || []) if (usePrice(s.id) && !use.some((u) => u.key === s.id)) use.push({ key: s.id, use: s.id, pic: s.id, name: USE[s.id].name, have: useCount(p, s.id), gold: usePrice(s.id) });
  const misc = ORE_TIERS.map(oreId).filter((id) => p.misc && p.misc[id] > 0 && miscPrice(id)).map((id) => ({ key: id, misc: id, pic: id, name: MISC[id].name, have: p.misc[id], gold: miscPrice(id) }));
  const back = (p.sold || []).map((s, i) => ({ key: 'back' + i, back: i, item: s.item || null, pic: s.use || s.misc, name: s.item ? itemName(s.item) : `${num(s.n)} ${(USE[s.use] || MISC[s.misc]).name}`, color: s.item ? RARITIES[s.item.rarity].color : '', says: s.item ? SLOT_NAMES[s.item.slot] || '' : '', gold: s.gold })).reverse();
  return [
    { id: 'gear', name: 'Gear', list: gear, none: 'No gear in your bag to sell.' }, { id: 'use', name: 'Potions', list: use, none: 'No potions to sell.' },
    { id: 'misc', name: 'Ore', list: misc, none: 'No Ore to sell.' }, { id: 'back', name: 'Buy back', list: back, none: `The last ${SHOP.back} things you sell stay here, at the price you were paid.` },
  ];
}

/** The gear nobody would miss: not locked, no better than what is worn, and not Mythic or above. */
export const spare = (world, list) => list.filter((g) => !g.why && g.item.rarity < 4 && !g.item.plus && !(world.itemWorth(g.item) > world.itemWorth(world.player.equipped[g.item.slot]))).map((g) => g.key);

/**
 * The window. `o`: { root, world(), npc(), npcId(), send(cmd), tooltip, offered(), quests(), talk(), close(), confirm(text, ok, fn), sfx }
 */
export function makeShop(o) {
  const st = { npc: null, tab: null, pick: null, n: 1, slot: null, sTab: 'gear', sPick: new Set(), sN: 1, sig: '' };
  const root = o.root;
  const say = () => { const n = o.npc(); return (n && (typeof n.shopLine === 'string' ? n.shopLine : n.idle || n.greet)) || ''; };
  const sig = () => { const p = o.world().player; return [o.npcId(), p.level, p.gold, p.tickets, p.dust, p.bag.length, p.bag.map((b) => b && b.id + (b.locked ? 'L' : '')).join(), (p.use || []).map((u) => u.id + u.n).join(), JSON.stringify(p.misc || {}), (p.sold || []).length, Object.keys(p.books || {}).length, o.npcId() === 'merchant' && o.world().merchant ? JSON.stringify(o.world().merchant.stock.map((s) => [s.sold, s.bought])) + Math.ceil(o.world().merchant.left / 60) : ''].join('|'); };

  const buyNow = (g, n) => { if (!g || g.why || g.done || g.cost.some((c) => (c.have || 0) < c.n * n)) return; if (g.slots && !st.slot) return; o.send(g.cmd(n, st.slot)); };
  const sellNow = (list, n) => {
    const w = o.world();
    if (!list.length) return;
    if (st.sTab === 'back') { o.send({ type: 'shopBack', i: list[0].back, gold: list[0].gold }); st.sPick.clear(); return; }
    const go = () => { o.send(list[0].item ? { type: 'shopSell', ids: list.map((g) => g.key) } : { type: 'shopSell', [list[0].use ? 'use' : 'misc']: list[0].key, n }); st.sPick.clear(); st.sN = 1; };
    const dear = list.filter((g) => g.item && (g.item.rarity >= 4 || g.item.plus > 0 || w.itemWorth(g.item) > w.itemWorth(w.player.equipped[g.item.slot])));
    if (dear.length) o.confirm(`${dear.length === 1 ? `<b style="color:${dear[0].color}">${esc(dear[0].name)}</b> is` : `${dear.length} of these are`} rare, upgraded or better than what you wear. Sell for ${num(list.reduce((a, g) => a + g.gold, 0))} gold?`, 'Sell', go); else go();
  };

  function counter(n, max, id) {
    return `<div class="sh-count" data-count="${id}"><button type="button" data-d="-1" aria-label="One fewer">−</button><input type="text" inputmode="numeric" value="${n}" aria-label="How many"><button type="button" data-d="1" aria-label="One more">+</button><button type="button" class="sh-max" data-d="max">Max ${num(max)}</button></div>`;
  }
  function render(keep = false) {
    const w = o.world(), p = w.player, npc = o.npc();
    if (!npc) return;
    if (st.npc !== o.npcId()) Object.assign(st, { npc: o.npcId(), tab: null, pick: null, n: 1, slot: null, sTab: 'gear', sPick: new Set(), sN: 1 });
    const tabs = shopTabs(w, npc), T = tabs.find((t) => t.id === st.tab) || tabs[0] || { goods: [] };
    st.tab = T.id;
    const g = T.goods.find((x) => x.key === st.pick) || T.goods.find((x) => !x.why && !x.done) || T.goods[0] || null;
    st.pick = g ? g.key : null;
    const cap = g && g.many ? Math.max(1, g.max) : 1;
    st.n = Math.max(1, Math.min(cap, st.n));
    if (g && g.slots && !g.slots.includes(st.slot)) st.slot = null;
    const sTabs = sellTabs(w, o.offered ? o.offered() : null), S = sTabs.find((t) => t.id === st.sTab) || sTabs[0];
    st.sPick = new Set([...st.sPick].filter((k) => S.list.some((x) => x.key === k && !x.why)));
    const picked = S.list.filter((x) => st.sPick.has(x.key)), one = picked.length === 1 ? picked[0] : null, stack = one && one.have > 0;
    if (stack) st.sN = Math.max(1, Math.min(one.have, st.sN));
    const scroll = keep ? [...root.querySelectorAll('.sh-list')].map((e) => e.scrollTop) : [0, 0];
    const short = g && g.cost.some((c) => (c.have || 0) < c.n * st.n);
    const buyWhy = !g ? '' : g.done || g.why || (short ? `Not enough ${g.cost.find((c) => (c.have || 0) < c.n * st.n).name.replace("Gold", "gold")}` : g.slots && !st.slot ? 'Choose a slot' : '');
    const face = p.spec || w.cls, total = st.sTab === 'back' ? (one ? one.gold : 0) : stack ? one.gold * st.sN : picked.reduce((a, x) => a + x.gold, 0);
    const backWhy = st.sTab === 'back' && one && p.gold < one.gold;
    const quests = o.quests ? o.quests() : 0;
    setGearWearer(p);
    root.classList.toggle('road', !!npc.merchant);
    root.innerHTML = `
      <section class="sh-half sh-buy" aria-label="What the shop has">
        <header class="sh-head">${o.face(o.npcId()) ? `<img src="${o.face(o.npcId())}" alt="" draggable="false">` : '<span class="sh-noface"></span>'}<div><small>${esc(npc.role || '')}</small><h2>${esc(npc.name)}</h2><p>${esc(say())}</p></div></header>
        <div class="sh-tabs${T.pic ? ' pics' : ''}" role="tablist">${tabs.map((t) => `<button type="button" role="tab" data-tab="${t.id}" aria-selected="${t === T}"${t.pic ? ` title="${esc(t.name)}"` : ''}>${t.pic ? `${goodImg(t.pic, 'small')}<b>${num(t.have)}</b>` : esc(t.name)}</button>`).join('')}</div>
        ${T.pic ? `<p class="sh-cur">${esc(T.name)}</p>` : ''}
        <div class="sh-list" role="listbox">${T.goods.map((x) => `<button type="button" role="option" class="sh-row${x.why || x.done ? ' off' : ''}" data-good="${esc(x.key)}" aria-selected="${x === g}"><span class="sh-pic"${x.color ? ` style="--c:${x.color}"` : ''}>${x.item ? gearIcon(x.item) : goodImg(x.pic)}</span><span class="sh-name"><b${x.color ? ` style="color:${x.color}"` : ''}>${x.item ? lvBadge(x.item) : ''}${esc(x.name)}</b><span class="sh-costs">${x.cost.map((c) => coin(c.pic, c.n, (c.have || 0) < c.n, c.name)).join('')}</span></span><em>${x.stars && !x.done && !x.why ? x.stars : esc(x.done || x.why || x.left || '')}</em></button>`).join('') || `<p class="sh-none">${esc(T.note || 'Nothing on the shelf.')}</p>`}</div>
        <footer class="sh-foot">${g ? `<p class="sh-says">${g.item ? `${flameStarsHtml(g.item)} ${esc(SLOT_NAMES[g.item.slot])}. ${esc(statLine(g.item))}` : esc(g.says)}${g.have != null ? ` <span>You carry ${num(g.have)}.</span>` : ''}</p>
          ${g.slots && g.slots.length ? `<div class="sh-slots">${g.slots.map((s) => `<button type="button" data-slot="${s}" aria-pressed="${st.slot === s}">${gearIcon(s)}<span>${SLOT_WORD[s]}</span></button>`).join('')}</div>` : ''}
          <div class="sh-do">${g.many ? counter(st.n, Math.max(0, g.max), 'buy') : ''}<button type="button" class="primary" data-buy-now ${buyWhy ? 'disabled' : ''}>${buyWhy ? esc(buyWhy) : `${esc(g.verb)} ${g.many ? `${num(st.n)} ` : ''}${g.cost.map((c) => coin(c.pic, c.n * st.n, false, c.name)).join('')}`}</button></div>` : ''}${T.note && !T.noteEmpty && T.goods.length ? `<p class="sh-note">${esc(T.note)}</p>` : ''}</footer>
      </section>
      <section class="sh-half sh-sell" aria-label="What you have">
        <header class="sh-head"><img src="portraits/class/${face}.webp" alt="" draggable="false"><div><h2>${esc(p.charName || 'Your bag')}</h2><p class="sh-gold">${goodImg('gold')}<b>${num(p.gold)}</b><span>gold</span>${npc.merchant ? `${goodImg('tickets')}<b class="sh-shards">${num(p.tickets)}</b><span>shards</span>` : ''}</p></div>
          <span class="sh-btns">${quests ? `<button type="button" class="ghost" data-talk>Quests</button>` : ''}<button type="button" class="ghost" data-close>Close <kbd>Esc</kbd></button></span></header>
        <div class="sh-tabs" role="tablist">${sTabs.map((t) => `<button type="button" role="tab" data-stab="${t.id}" aria-selected="${t === S}">${esc(t.name)}${t.list.length ? ` <i>${t.list.length}</i>` : ''}</button>`).join('')}</div>
        <div class="sh-list" role="listbox" aria-multiselectable="${S.id === 'gear'}">${S.list.map((x) => `<button type="button" role="option" class="sh-row${x.why ? ' off' : ''}" data-mine="${esc(x.key)}" aria-selected="${st.sPick.has(x.key)}"><span class="sh-pic"${x.color ? ` style="--c:${x.color}"` : ''}>${x.item ? gearIcon(x.item) : goodImg(x.pic)}</span><span class="sh-name"><b${x.color ? ` style="color:${x.color}"` : ''}>${x.item ? lvBadge(x.item) : ''}${esc(x.name)}</b><span class="sh-costs">${coin('gold', x.gold, false, 'Gold')}${x.have ? '<small>each</small>' : ''}</span></span><em>${x.why ? esc(x.why) : x.have ? `×${num(x.have)}` : esc(x.says || '')}</em></button>`).join('') || `<p class="sh-none">${esc(S.none)}</p>`}</div>
        <footer class="sh-foot"><div class="sh-do">${stack ? counter(st.sN, one.have, 'sell') : S.id === 'gear' && S.list.length ? '<button type="button" class="ghost" data-spare title="Everything no better than what you wear. Never Mythic or above, upgraded or locked.">Pick what I don\'t need</button>' : ''}
          <button type="button" class="primary" data-sell-now ${picked.length && !backWhy ? '' : 'disabled'}>${!picked.length ? (S.id === 'back' ? 'Pick something to buy back' : 'Pick something to sell') : backWhy ? 'Not enough gold' : `${S.id === 'back' ? 'Buy back' : `Sell ${stack ? num(st.sN) : picked.length > 1 ? picked.length : ''}`} ${coin('gold', total, false, 'Gold')}`}</button></div>
          <p class="sh-note">${S.id === 'gear' ? 'Scrapping it in your inventory gives scrap and Ore instead.' : S.id === 'back' ? 'At what you were paid.' : 'Double-click sells one.'}</p></footer>
      </section>`;
    root.querySelectorAll('.sh-list').forEach((e, i) => { e.scrollTop = scroll[i] || 0; });
    const goodOf = (k) => T.goods.find((x) => x.key === k), mineOf = (k) => S.list.find((x) => x.key === k);
    for (const b of root.querySelectorAll('[data-tab]')) b.onclick = () => { st.tab = b.dataset.tab; st.pick = null; st.n = 1; o.sfx(); render(); };
    for (const b of root.querySelectorAll('[data-stab]')) b.onclick = () => { st.sTab = b.dataset.stab; st.sPick.clear(); st.sN = 1; o.sfx(); render(); };
    for (const b of root.querySelectorAll('[data-good]')) {
      const x = goodOf(b.dataset.good);
      b.onclick = (e) => { if (st.pick === x.key && e.detail === 2) return buyNow(x, 1); if (st.pick !== x.key) { st.pick = x.key; st.n = 1; render(true); } };
      b.oncontextmenu = (e) => { e.preventDefault(); st.pick = x.key; if (!x.slots) buyNow(x, 1); render(true); };
      if (x.item) { b.onmouseenter = () => o.tooltip.show(itemTooltip(x.item, p.equipped[x.item.slot]), b, x.color, !!RARITIES[x.item.rarity].effect); b.onmouseleave = () => o.tooltip.hide(); }
    }
    for (const b of root.querySelectorAll('[data-mine]')) {
      const x = mineOf(b.dataset.mine);
      b.onclick = (e) => {
        if (x.why) return;
        if (e.detail === 2) { st.sPick = new Set([x.key]); return sellNow([x], 1); }
        if (S.id === 'gear') { if (st.sPick.has(x.key)) st.sPick.delete(x.key); else st.sPick.add(x.key); } else { st.sPick = new Set([x.key]); st.sN = 1; }
        render(true);
      };
      b.oncontextmenu = (e) => { e.preventDefault(); if (!x.why) sellNow([x], 1); };
      if (x.item) { b.onmouseenter = () => o.tooltip.show(itemTooltip(x.item, p.equipped[x.item.slot]), b, x.color, !!RARITIES[x.item.rarity].effect); b.onmouseleave = () => o.tooltip.hide(); }
    }
    for (const b of root.querySelectorAll('[data-slot]')) b.onclick = () => { st.slot = b.dataset.slot; render(true); };
    for (const c of root.querySelectorAll('[data-count]')) {
      const buy = c.dataset.count === 'buy', max = buy ? cap : one.have, set = (v) => { const n = Math.max(1, Math.min(max, Math.floor(Number(v) || 1))); if (buy) st.n = n; else st.sN = n; render(true); };
      for (const b of c.querySelectorAll('button')) b.onclick = (e) => set(b.dataset.d === 'max' ? max : (buy ? st.n : st.sN) + Number(b.dataset.d) * (e.shiftKey ? 10 : 1));
      c.querySelector('input').onchange = (e) => set(String(e.target.value).replace(/\D/g, ''));
    }
    const on = (q, f) => { const b = root.querySelector(q); if (b) b.onclick = f; };
    on('[data-buy-now]', () => buyNow(g, st.n));
    on('[data-sell-now]', () => sellNow(picked, stack ? st.sN : 1));
    on('[data-spare]', () => { st.sPick = new Set(spare(w, S.list)); if (!st.sPick.size) o.say('Nothing here to spare: the rest is locked, upgraded, Mythic or better, or beats what you wear.'); render(true); });
    on('[data-talk]', () => o.talk());
    on('[data-close]', () => o.close());
    st.sig = sig();
  }
  return { render: () => { st.npc = null; render(); }, tick: () => { if (st.sig !== sig() && !(document.activeElement && root.contains(document.activeElement) && document.activeElement.tagName === 'INPUT')) { o.tooltip.hide(); render(true); } } };
}
