// (2.56.0) Where materials become things. Ko Ko, 25 December 2026: "Crafting gear also should only be done through the crafting profession (like maple with their professions
// like alchemy etc). fragments for gear should be traded from NPCs not randomly exchanged in the inventory."
//   traderShop   Crake, in Haven: Immortal Fragments, Eternal Fragments, Boss Coins, shards and Wishdust, for what each buys
//   gearBench    Bastian's Smithing, in the Wishkeep: gear from Ore
//   cubeBench    Mira's Glasswork, there: cubes from Ore and Boss Coins
import { GEAR_SETS, GEAR_SLOTS } from '../sim/gear.js';
import { ORE_TIERS, oreId, CRAFT, SHOP_GEAR, TROPHY, smithNeed, GLASS_NEED } from '../sim/gearsources.js';
import { ODDS } from '../sim/oddments.js'; // (2.60.0)
import { CUBES, CUBE_CRAFT, cubeCount } from '../sim/potentials.js';
import { ETERNAL } from '../sim/eternal.js';
import { goodImg } from './goods.js';
import { gearIcon } from './hud.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const SLOT_WORD = { weapon: 'Weapon', helm: 'Helm', chest: 'Armor', boots: 'Boots', ring: 'Ring' };
const num = (n) => Number(n || 0).toLocaleString('en-US');
/** A price as pictures: green when there is enough, red when not. */
const price = (parts) => `<div class="tr-price">${parts.map(([pic, have, need, name]) => `<span class="rw${have >= need ? '' : ' short'}" title="${esc(name)}: you have ${num(have)}">${goodImg(pic)}<b>${num(need)}</b><i>${esc(name)}</i></span>`).join('')}</div>`;

function tiles(root, slots, why, onClick) {
  const row = document.createElement('div');
  row.className = 'tr-slots';
  for (const slot of slots) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'tr-slot';
    b.dataset.slot = slot;
    b.innerHTML = `${gearIcon(slot)}<span>${SLOT_WORD[slot]}</span>`;
    b.disabled = !!why;
    if (why) b.title = why;
    b.addEventListener('click', () => onClick(slot));
    row.appendChild(b);
  }
  root.appendChild(row);
}
function card(list, pic, name, says, cost, why) {
  const el = document.createElement('div');
  el.className = 'recipe tr-card' + (why ? ' cant' : '');
  el.innerHTML = `${goodImg(pic, 'big') || '<span></span>'}<div><b>${esc(name)}</b><span>${esc(says)}</span>${price(cost)}</div>`;
  list.appendChild(el);
  return el;
}
function button(el, label, why, onClick) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = why ? 'ghost' : 'primary';
  b.textContent = label;
  b.disabled = !!why;
  if (why) b.title = why;
  b.addEventListener('click', onClick);
  el.appendChild(b);
}
const head = (list, pic, name, have) => list.insertAdjacentHTML('beforeend', `<h4 class="tr-head">${goodImg(pic)}<span>${esc(name)}</span><small>you have <b>${num(have)}</b></small></h4>`);

let shopTab = 'fragment';
/** Crake's scale. `send(cmd)`; `redraw()` after a tab is chosen. */
export function traderShop(list, world, send, redraw) {
  const p = world.player, m = p.misc || {}, full = p.bag.length >= world.bagSize(p) ? 'Your bag is full' : '';
  const tabs = [['fragment', 'Immortal Fragments', m.fragment], ['eternalFragment', 'Eternal Fragments', m.eternalFragment], ['coin', 'Boss Coins', m.coin], ['tickets', 'Shards', p.tickets], ['dust', 'Wishdust', p.dust]];
  const bar = document.createElement('div');
  bar.className = 'tr-tabs';
  bar.setAttribute('role', 'tablist');
  for (const [id, name, n] of tabs) {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('role', 'tab');
    b.setAttribute('aria-selected', String(shopTab === id));
    b.dataset.tab = id;
    b.innerHTML = `${goodImg(id)}<span>${name}</span><b>${num(n)}</b>`;
    b.addEventListener('click', () => { shopTab = id; redraw(); });
    bar.appendChild(b);
  }
  list.appendChild(bar);
  const box = document.createElement('div');
  box.className = 'recipes';
  list.appendChild(box);
  if (shopTab === 'fragment') {
    const have = m.fragment || 0;
    for (const T of TROPHY) {
      const why = p.level < T.level ? `From level ${T.level}` : have < T.cost ? `Needs ${T.cost} Immortal Fragments` : T.slot ? full : '';
      const el = card(box, T.pic, T.name, T.says, [['fragment', have, T.cost, 'Immortal Fragments']], why);
      if (T.slot) tiles(el, GEAR_SLOTS, why, (slot) => send({ type: 'trophyTrade', id: T.id, slot }));
      else button(el, 'Trade', why, () => send({ type: 'trophyTrade', id: T.id }));
    }
    box.insertAdjacentHTML('beforeend', '<p class="tr-from">The daily and weekly bosses of the Boss Hall give them, from level 100.</p>');
  } else if (shopTab === 'eternalFragment') {
    const have = m.eternalFragment || 0, need = ETERNAL.forgeFrags, left = GEAR_SLOTS.filter((s) => !world.eternalAt(s));
    const why = !left.length ? 'You have all five' : have < need ? `Needs ${need} Eternal Fragments` : '';
    const el = card(box, 'eternalFragment', 'An Eternal piece', left.length ? 'Worn from level 200, and it grows. One for each slot; it can never be lost, scrapped or traded.' : 'All five are yours already. Raise them in the Eternal tab of your inventory.', [['eternalFragment', have, need, 'Eternal Fragments']], why);
    if (left.length) tiles(el, left, why, (slot) => send({ type: 'forgeEternal', slot }));
    box.insertAdjacentHTML('beforeend', '<p class="tr-from">Only the weekly bosses of the Boss Hall give them.</p>');
  } else if (shopTab === 'tickets' || shopTab === 'dust') { // (2.60.0) sim/oddments.js
    const have = p[shopTab] || 0, unit = shopTab === 'tickets' ? 'shards' : 'Wishdust';
    for (const o of ODDS.filter((x) => x.cur === shopTab)) {
      const left = world.oddLeft(o.id);
      const why = left <= 0 ? (o.glow ? 'Yours already' : 'No more this week') : have < o.cost ? `Needs ${num(o.cost)} ${unit}` : '';
      const el = card(box, o.pic || o.id, o.name, o.glow ? o.says : `${o.says} ${left} left this week.`, [[shopTab, have, o.cost, unit]], why);
      button(el, left <= 0 && o.glow ? 'Yours' : 'Trade', why, () => send({ type: 'oddTrade', id: o.id }));
    }
    box.insertAdjacentHTML('beforeend', `<p class="tr-from">${shopTab === 'tickets' ? 'From the Echo Gauntlet, the World Boss, world events and Wishthieves; now and then from any enemy.' : 'From elites, Storied enemies and Wishthieves, and from scrapping Mythic and better gear.'}</p>`);
  } else {
    const have = m.coin || 0;
    for (const [t, cost] of Object.entries(SHOP_GEAR)) {
      const tier = Number(t), set = GEAR_SETS[tier];
      const why = p.level < tier - 10 ? `From level ${tier - 10}` : have < cost ? `Needs ${cost} Boss Coins` : full;
      const el = card(box, 'ore' + tier, `${set.name} gear`, `Level ${tier}: ${set.area}'s own set.`, [['coin', have, cost, 'Boss Coins']], why);
      tiles(el, GEAR_SLOTS, why, (slot) => send({ type: 'buyGear', tier, slot }));
    }
    box.insertAdjacentHTML('beforeend', '<p class="tr-from">From the Boss Hall (Hard pays more), and the bosses of the Deep and Caelum.</p>');
  }
}

let benchTier = 0;
/** Gear from Ore, at Bastian's bench. */
export function gearBench(list, world, lvl, send, redraw) {
  const p = world.player, m = p.misc || {};
  const seen = ORE_TIERS.filter((t) => (p.tiersOpen && p.tiersOpen[t]) || (m[oreId(t)] || 0) > 0 || t <= p.level + 10);
  if (!seen.length) return;
  const canMake = (t) => t <= p.level && p.tiersOpen && p.tiersOpen[t] && lvl >= smithNeed(t);
  // it opens on the best gear there is Ore for, then the best that can be made (2.59.0)
  if (!seen.includes(benchTier)) { const r = [...seen].reverse(); benchTier = r.find((t) => canMake(t) && (m[oreId(t)] || 0) >= CRAFT.ore) || r.find(canMake) || r.find((t) => t <= p.level) || seen[0]; }
  const have = m[oreId(benchTier)] || 0, set = GEAR_SETS[benchTier];
  list.insertAdjacentHTML('beforeend', `<h4 class="tr-head"><span>Make gear</span><small>done while you wait, and it teaches Smithing</small></h4>`);
  const bar = document.createElement('div');
  bar.className = 'tr-tiers';
  for (const t of seen) {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.tier = String(t);
    b.className = (t === benchTier ? 'on' : '') + (p.tiersOpen && p.tiersOpen[t] ? '' : ' shut');
    b.title = `${GEAR_SETS[t].name}, level ${t}`;
    b.innerHTML = `${goodImg(oreId(t))}<b>${num(m[oreId(t)])}</b><span>Lv ${t}</span>`;
    b.addEventListener('click', () => { benchTier = t; redraw(); });
    bar.appendChild(b);
  }
  list.appendChild(bar);
  const gold = CRAFT.gold(benchTier), need = smithNeed(benchTier);
  const why = !(p.tiersOpen && p.tiersOpen[benchTier]) ? `Beat the boss of ${set.area} first` : lvl < need ? `Smithing level ${need}` : have < CRAFT.ore ? `Needs ${CRAFT.ore} ${set.name} Ore` : p.gold < gold ? `Needs ${num(gold)} gold` : p.bag.length >= world.bagSize(p) ? 'Your bag is full' : '';
  const box = document.createElement('div');
  box.className = 'recipes';
  list.appendChild(box);
  const el = card(box, oreId(benchTier), `${set.name} gear, level ${benchTier}`, why && !/^Needs/.test(why) ? (/^Smithing/.test(why) ? `From ${why}.` : `${why}.`) : 'Choose a slot. Its flames are rolled as it is made.', [[oreId(benchTier), have, CRAFT.ore, `${set.name} Ore`], ['gold', p.gold, gold, 'gold']], why);
  tiles(el, GEAR_SLOTS, why, (slot) => send({ type: 'craftGear', tier: benchTier, slot }));
}

/** Cubes from Ore, Boss Coins and gold, at Mira's bench. */
let prismOre = 0;
export function cubeBench(list, world, lvl, send, redraw) {
  const p = world.player, m = p.misc || {}, P = CUBE_CRAFT.prism, W = CUBE_CRAFT.wishglass, coins = m.coin || 0;
  const from = ORE_TIERS.filter((t) => t >= P.oreFrom && (m[oreId(t)] || 0) > 0);
  if (p.level < P.oreFrom - 10 && !from.length) return;
  list.insertAdjacentHTML('beforeend', '<h4 class="tr-head"><span>Make cubes from Ore</span><small>done while you wait</small></h4>');
  const box = document.createElement('div');
  box.className = 'recipes';
  list.appendChild(box);
  { // (2.59.0) one card: from whichever Ore there is most of, or the one you choose (it was a card for each Ore, all making the same cube)
    const L = from.length ? from : [P.oreFrom], most = [...L].sort((a, b) => (m[oreId(b)] || 0) - (m[oreId(a)] || 0))[0], t = L.includes(prismOre) ? prismOre : most;
    const have = m[oreId(t)] || 0, set = GEAR_SETS[t];
    const why = lvl < GLASS_NEED.prism ? `Glasswork level ${GLASS_NEED.prism}` : have < P.ore ? `Needs ${P.ore} ${set.name} Ore` : coins < P.coins ? `Needs ${P.coins} Boss Coins` : p.gold < P.gold ? `Needs ${num(P.gold)} gold` : '';
    const el = card(box, 'prism', CUBES.prism.name, `Rolls a piece's potential again, up to Epic.${lvl < GLASS_NEED.prism ? ` From ${why}.` : ''}`, [[oreId(t), have, P.ore, `${set.name} Ore`], ['coin', coins, P.coins, 'Boss Coins'], ['gold', p.gold, P.gold, 'gold']], why);
    if (L.length > 1) {
      const pick = document.createElement('div');
      pick.className = 'tr-tiers tr-ores';
      for (const o of L) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = o === t ? 'on' : '';
        b.title = `Use ${GEAR_SETS[o].name} Ore`;
        b.innerHTML = `${goodImg(oreId(o))}<b>${num(m[oreId(o)])}</b><span>Lv ${o}</span>`;
        b.addEventListener('click', () => { prismOre = o; if (redraw) redraw(); });
        pick.appendChild(b);
      }
      el.querySelector('div').appendChild(pick);
    }
    button(el, 'Make', why, () => send({ type: 'craftCube', id: 'prism', tier: t }));
  }
  const have = cubeCount(p, 'prism');
  const why = lvl < GLASS_NEED.wishglass ? `Glasswork level ${GLASS_NEED.wishglass}` : have < W.prisms ? `Needs ${W.prisms} ${CUBES.prism.name}s` : coins < W.coins ? `Needs ${W.coins} Boss Coins` : p.gold < W.gold ? `Needs ${num(W.gold)} gold` : '';
  const el = card(box, 'wishglass', CUBES.wishglass.name, `Rolls a piece's potential again, up to Mythic.${lvl < GLASS_NEED.wishglass ? ` From ${why}.` : ''}`, [['prism', have, W.prisms, `${CUBES.prism.name}s`], ['coin', coins, W.coins, 'Boss Coins'], ['gold', p.gold, W.gold, 'gold']], why);
  button(el, 'Make', why, () => send({ type: 'craftCube', id: 'wishglass' }));
}
