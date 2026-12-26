// (2.56.0) Where materials become things. Ko Ko, 25 December 2026: "Crafting gear also should only be done through the crafting profession (like maple with their professions
// like alchemy etc). fragments for gear should be traded from NPCs not randomly exchanged in the inventory."
//   (Crake's trades, and every other shop: ui/counter.js since 2.62.0)
//   gearBench    Bastian's Smithing, in the Wishkeep: gear from Ore
//   cubeBench    Mira's Glasswork, there: cubes from Ore and Boss Coins
import { GEAR_SETS, GEAR_SLOTS } from '../sim/gear.js';
import { ORE_TIERS, oreId, CRAFT, smithNeed, GLASS_NEED } from '../sim/gearsources.js';
import { CUBES, CUBE_CRAFT, cubeCount } from '../sim/potentials.js';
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
  b.className = why ? 'ghost' : 'primary is-trade';
  b.textContent = label;
  b.disabled = !!why;
  if (why) b.title = why;
  b.addEventListener('click', onClick);
  el.appendChild(b);
}
const head = (list, pic, name, have) => list.insertAdjacentHTML('beforeend', `<h4 class="tr-head">${goodImg(pic)}<span>${esc(name)}</span><small>you have <b>${num(have)}</b></small></h4>`);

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
  list.insertAdjacentHTML('beforeend', '<h4 class="tr-head"><span>Make prisms from Ore</span><small>done while you wait</small></h4>');
  const box = document.createElement('div');
  box.className = 'recipes';
  list.appendChild(box);
  { // (2.59.0) one card: from whichever Ore there is most of, or the one you choose (it was a card for each Ore, all making the same cube)
    const L = from.length ? from : [P.oreFrom], most = [...L].sort((a, b) => (m[oreId(b)] || 0) - (m[oreId(a)] || 0))[0], t = L.includes(prismOre) ? prismOre : most;
    const have = m[oreId(t)] || 0, set = GEAR_SETS[t];
    const why = lvl < GLASS_NEED.prism ? `Glasswork level ${GLASS_NEED.prism}` : have < P.ore ? `Needs ${P.ore} ${set.name} Ore` : coins < P.coins ? `Needs ${P.coins} Boss Coins` : p.gold < P.gold ? `Needs ${num(P.gold)} gold` : '';
    const el = card(box, 'prism', CUBES.prism.name, `Rolls a piece's Bonus Lines again, up to Epic.${lvl < GLASS_NEED.prism ? ` From ${why}.` : ''}`, [[oreId(t), have, P.ore, `${set.name} Ore`], ['coin', coins, P.coins, 'Boss Coins'], ['gold', p.gold, P.gold, 'gold']], why);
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
  const el = card(box, 'wishglass', CUBES.wishglass.name, `Rolls a piece's Bonus Lines again, up to Mythic.${lvl < GLASS_NEED.wishglass ? ` From ${why}.` : ''}`, [['prism', have, W.prisms, `${CUBES.prism.name}s`], ['coin', coins, W.coins, 'Boss Coins'], ['gold', p.gold, W.gold, 'gold']], why);
  button(el, 'Make', why, () => send({ type: 'craftCube', id: 'wishglass' }));
}
