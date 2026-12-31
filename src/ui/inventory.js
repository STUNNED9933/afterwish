// The gear drawer: equipped items, stats, and the bag.
import { an } from '../sim/an.js';
import { starlightOf } from '../sim/starlit.js'; // (2.57.0)
import { goodImg } from './goods.js'; // (2.52.0)
import { useArt } from './emberroad.js'; // (2.38.0)
import { sourcesOf, usesOf } from '../sim/sources.js';
import { CONFIG } from '../config.js';
import { ECHOES } from '../sim/rebirth.js';
import { renderLoom } from './loom.js'; // (1.10)
import { renderPotentials } from './potentials.js'; // (1.17)
import { canPotential, CUBE_IDS, cubeCount, CUBES, POT_GRADES, POT_LINES } from '../sim/potentials.js';
import { wearLevel, flameText, flameCost, flameBlock, FLAME_COLORS, SAND_MAX_TIER, flameParts, GEAR_TIERS, GEAR_SETS, GEAR_SLOTS, tierFor, tierOfOld, setEffect, STARTER_TIER, RARITY_PLAIN_MAX, FIELD_RARITY_MAX } from '../sim/gear.js'; // (14 Dec) flames, rolled whole
import { renderCosmetics } from './cosmetics.js';
const esc = (x) => String(x ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
import { renderForge } from './forge.js'; // (gear rework, stage 8)
import { LIB, LIB_SKILLS } from '../sim/liberate.js'; // (stage 7)
import { stepCost } from '../sim/loom.js';
import { MAX_STARS as TT_MAX_STARS } from '../sim/items.js'; // (2.20.0) the tooltip's row of stars
import { itemTypeName, SLOTS, SLOT_NAMES, STAT_KEYS, STATS, RARITIES, EFFECTS, effectFor, itemScore, itemStats, itemName, scrapValue, formatStat, SETS, setCounts, enchantable, enchantCost, dustValue, MISC, MISC_IDS, rerollCost, sandCost, reforgeChoices, rollQuality, rollTier, lineTier, topTier, statRange, isMainStat, bestUpgrades, REROLL_PITY, starPotency } from '../sim/items.js';
import { SPECS } from '../sim/talents.js';
import { CLASSES } from '../sim/classes.js'; // (2.77.2) the tooltip of a piece put aside for another class asked for it, and there was none: no tooltip at all
import { statIcon } from './staticons.js';
import { svg, gearIcon, gearClassNow, gearSpecNow } from './hud.js';
import { paintedIcon } from './itemicons.js'; // (1.7)
import { steadyRatings, ratingsWith, signed } from '../power.js';
import { itemLore } from './lore.js';
import { fellowshipBonus } from '../sim/fellowship.js';
import { renderArmory } from './armory.js'; // (0.82)
import { ETERNAL, ETERNAL_PASSIVES, passiveText, slotsOpen, xpToMax, feedValue, nextSlotAt, feed as feedPreview } from '../sim/eternal.js';
import { renderWishkin } from './wishkin.js'; // (1.82)
import { USE, USE_IDS, BAG, BAG_PLUS_MAX, HP_IDS, MP_IDS, useSlots, useCount, slotKind, useSays } from '../sim/consumables.js'; // (1.94); (1.99) the bags as MapleStory has them

// Set while the gear drawer is open: Combat Power if an item were worn (for its tooltip).
let powerProbe = null;
let outworkedProbe = null; // (2.24.1) (item) => the worn piece, of a higher level and not yet worked, would pass it
// ...and how many pieces of each set are worn (0.29).
let setsWorn = {};
// (2.6.8) who is looking: their level and what they wear, for a piece's verdict ("the best level you can wear")
let wearer = null;
/**
 * (2.12.2) Is a piece better for this hero? By their real power with it on (World.gearGain), not the gear score alone
 * (Ko Ko: "it seems wrong for a weapon with perfect flame to be not considered an upgrade"). Measured once per piece
 * while the hero's gear, level and subclass stay the same; a piece far behind on paper is not measured.
 */
const gainCache = { sig: '', map: new Map() };
export function gearGainOf(world, item) {
  const p = world && world.player;
  if (!item || !p) return 0;
  const worn = p.equipped[item.slot];
  if (worn === item) return 0;
  if (!worn) return 1;
  if (!world.gearGain) return itemScore(item, world.cls, p.spec) - itemScore(worn, world.cls, p.spec);
  if (itemScore(item, world.cls, p.spec) < itemScore(worn, world.cls, p.spec) * 0.8) return -1;
  const sig = [p.level, p.spec, p.ap ? p.ap.str + '.' + p.ap.dex + '.' + p.ap.int + '.' + p.ap.luk : '', ...Object.values(p.equipped).map((it) => (it ? it.id + ':' + (it.plus || 0) + ':' + (it.stars || 0) + ':' + JSON.stringify(it.flames || '') : '-'))].join('|');
  if (sig !== gainCache.sig) { gainCache.sig = sig; gainCache.map.clear(); }
  const key = item.id + ':' + (item.plus || 0) + ':' + (item.stars || 0) + ':' + JSON.stringify(item.flames || '');
  if (!gainCache.map.has(key)) gainCache.map.set(key, world.outworked && world.outworked(item) ? -1e-6 : world.gearGain(item)); // (2.24.1) not the old piece a new level's one was just worn over: "Wear upgrades" leaves it too
  return gainCache.map.get(key);
}
/** The upgrade test, as the arrow, the badge and the town's chests show it. */
export const isUpgrade = (world, item) => !!item && gearGainOf(world, item) > 0.0005;
/**
 * (2.24.1) Not better as it stands, but better once the Anvil has worked it as far as what is worn (World.gearWorked):
 * { gain, plus, scrap, gold }, or null. A new level's piece comes out at +0 and an old one at +5 outscores it, so the
 * arrow stayed dark on the very piece worth changing to. Measured once per piece, as the arrow is.
 */
const workedCache = { sig: '', picks: new Map() };
/** (2.24.1) The bag's pieces to work on, one a slot (World.anvilPicks): Map of piece -> { gain, piece, plus, scrap, gold }. */
export function anvilPicksOf(world, skip = null) {
  const p = world && world.player;
  if (!p || !world.anvilPicks) return new Map();
  const sig = [p.level, p.spec, ...Object.values(p.equipped).map((it) => (it ? it.id + ':' + (it.plus || 0) + ':' + (it.stars || 0) : '-')), '/', ...(p.bag || []).map((it) => (it ? it.id + ':' + (it.plus || 0) : '-')), skip ? [...skip].join(',') : ''].join('|');
  if (sig !== workedCache.sig) {
    workedCache.sig = sig; workedCache.picks = new Map();
    for (const i of Object.values(world.anvilPicks(skip))) { const it = p.bag[i], w = it && world.gearWorked(it); if (w) workedCache.picks.set(it, w); }
  }
  return workedCache.picks;
}
export const setGearWearer = (p) => { wearer = p ? { level: p.level || 1, equipped: p.equipped || {} } : null; };

/**
 * (2.6.8) Ko Ko, 19 Dec 2026: "it's quite confusing that weapons can have immortal rarity even though they are not end
 * game items. Can we have clearer way for players to determine how good a gear is, as well as know what gear to chase
 * (without spoilers)? ... Also the red stat colors make it look bad like it has negative effects."
 * A piece now leads with its level (what decides most of its strength, and what to chase); its flames are a grade of
 * six stars, so "Immortal" no longer reads as an endgame item. The rarity's colour stays on the name.
 */
export const FLAME_GRADES = ['No flames', 'Good', 'Fine', 'Great', 'Superb', 'Exquisite', 'Perfect'];
const setStat = (k, v) => (k === 'atk' ? `+${v} Attack` : formatStat(k, v)); // a set's Attack is the class's own (Attack or Spell Power)
const pieceTier = (it) => (it.rv === 5 ? it.tier || STARTER_TIER : tierOfOld(it.ilvl));
export function flameStarsHtml(item, small = false) {
  const r = Math.min(6, item.rarity || 0), top = item.boss ? 6 : item.field ? FIELD_RARITY_MAX : RARITY_PLAIN_MAX;
  const title = `Flames: ${FLAME_GRADES[r]} (${r} of 6 stars). ${item.boss ? 'Boss gear can roll all six.' : `Gear that is not a boss's rolls up to ${top}.`}`;
  return `<span class="fl-stars${small ? ' small' : ''}" style="--fc:${RARITIES[r].color}" title="${title}">${'★'.repeat(r)}<i>${'★'.repeat(Math.max(0, 6 - r))}</i></span>`;
}
/**
 * (2.108.0) A piece's level, the first thing to read on it. Ko Ko: "can you make the gear level more standing out now that it is the most important thing players would look at". One number, one colour rule wherever a
 * piece is shown: gold, the best this hero can wear; pale, an older one; blue, not yet.
 */
export function lvState(item) {
  if (!item || item.rv !== 5 || item.starter || !wearer) return 'old'; const t = pieceTier(item);
  return wearLevel(item) > wearer.level ? 'later' : t >= tierFor(wearer.level) ? 'best' : 'old';
}
export const lvNum = (item) => (item.eternal ? 200 : item.rv === 5 ? pieceTier(item) : item.ilvl || 1);
const LV_SAYS = { best: 'The best level you can wear', old: 'Below the best level you can wear', later: 'You cannot wear it yet' };
export const lvBadge = (item, cls = '') => `<span class="glv ${lvState(item)} ${cls}" title="${LV_SAYS[lvState(item)]}"><small>LV</small>${lvNum(item)}</span>`;
const slotTier = (eq, slot) => (eq && eq[slot] ? pieceTier(eq[slot]) : 0);
/** What a piece means for the one looking at it: one short line, and whether it is good news. */
function pieceVerdict(item) {
  if (!wearer || item.rv !== 5 || item.starter) return null;
  const t = pieceTier(item), can = tierFor(wearer.level);
  if (wearLevel(item) > wearer.level) return { cls: 'later', text: `Wear it at level ${wearLevel(item)} (you are ${wearer.level})` };
  if (t > wearer.level) return { cls: 'best', text: `Made to fit you: a level ${t} weapon you can wear now` };
  if (t < can) return { cls: 'low', text: `You can wear level ${can} gear now` };
  const mine = wearer.equipped[item.slot];
  if (mine && mine !== item && pieceTier(mine) === t && (mine.rarity || 0) > (item.rarity || 0)) return { cls: 'low', text: 'The best level you can wear, with weaker flames than yours' };
  return { cls: 'best', text: 'The best level you can wear' };
}
/** (2.6.8) The set a piece belongs to (pieces of one level count together, any slot): how many worn, what each step gives. */
function pieceSetHtml(item) {
  const t = pieceTier(item), set = GEAR_SETS[t];
  if (!set || item.rv !== 5) return '';
  const n = wearer ? GEAR_SLOTS.filter((sl) => slotTier(wearer.equipped, sl) === t).length : 0;
  const step = (k) => { const a = setEffect(t, k), b = setEffect(t, k - 1); return Object.keys(a).filter((key) => a[key] !== (b[key] || 0)).map((key) => setStat(key, a[key] - (b[key] || 0))).join(', '); };
  return `<div class="tt-set"><b>${set.name} set</b> &middot; ${n} of 5 worn${[2, 3, 4, 5].map((k) => `<div class="${n >= k ? 'on' : ''}">(${k}) ${step(k)}</div>`).join('')}</div>`;
}
const chaseOpen = () => { try { return localStorage.getItem('afterwish-chase') === '1'; } catch { return false; } };
/** (2.6.8) The equipment panel's "what to chase": the level of gear open to you, the set, and flames. No names ahead. */
export function chaseHtml(p) {
  if (!p) return '';
  const lv = p.level || 1, can = tierFor(lv), eq = p.equipped || {};
  const below = GEAR_SLOTS.filter((sl) => slotTier(eq, sl) < can).map((sl) => SLOT_NAMES[sl].toLowerCase());
  const list = (a) => (a.length > 1 ? a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1] : a[0]);
  const lines = [];
  if (lv < GEAR_TIERS[0]) lines.push(`Your first set comes at level ${GEAR_TIERS[0]}: enemies there drop it, and bosses drop it with better flames.`);
  else if (below.length) lines.push(`<b>Level ${can} gear</b> is open to you. Still below it: your ${list(below)}. Enemies of level ${can} and up drop it, bosses with better flames.`);
  else {
    const next = GEAR_TIERS.find((t) => t > can);
    lines.push(next ? `All your gear is <b>level ${can}</b>, the best you can wear. Next: <b>level ${next}</b> gear, at level ${next} (you are ${lv}).` : `All your gear is level ${can}: the highest there is.`);
  }
  if (lv >= GEAR_TIERS[0] && GEAR_SETS[can]) {
    const n = GEAR_SLOTS.filter((sl) => slotTier(eq, sl) === can).length;
    if (n < 5) lines.push(`${GEAR_SETS[can].name} set: ${n} of 5 worn.${n < 2 ? ' Two pieces start its bonus.' : ` One more adds ${(() => { const a = setEffect(can, n + 1), b = setEffect(can, n); return Object.keys(a).filter((k) => a[k] !== (b[k] || 0)).map((k) => setStat(k, a[k] - (b[k] || 0))).join(', '); })()}.`}`);
  }
  const worn = GEAR_SLOTS.map((sl) => eq[sl]).filter((it) => it && it.rv === 5 && !it.starter);
  if (worn.length) {
    const weakest = worn.reduce((a, b) => ((b.rarity || 0) < (a.rarity || 0) ? b : a));
    if ((weakest.rarity || 0) < 6) lines.push(`Weakest flames: your ${SLOT_NAMES[weakest.slot].toLowerCase()} ${flameStarsHtml(weakest, true)}. Roll them again with Flames, or find a boss's piece.`);
  }
  const head = lv < GEAR_TIERS[0] ? `Level ${GEAR_TIERS[0]} gear` : below.length ? `Level ${can} gear: ${5 - below.length} of 5` : worn.length && worn.some((it) => (it.rarity || 0) < 6) ? 'Better flames' : 'All done for now';
  return `<details class="gear-chase"${chaseOpen() ? ' open' : ''}><summary><span class="gc-title">Next for your gear</span><b>${head}</b></summary>${lines.map((l) => `<div>${l}</div>`).join('')}</details>`;
}

const $ = (id) => document.getElementById(id);

/**
 * (2.20.0) Ko Ko, 22 December 2026 (with a MapleStory dagger's tooltip): "i like the maple's version of gear better
 * overall anyways including the way potential lines are dispalyed". A piece of the game's own gear reads as that
 * tooltip does: its stars in a row on top, the name, the Potential's grade under it, each stat as "STR : +75 (60 +15)"
 * (what the piece has by itself, then what its flames and its upgrades add, each in its own colour), and the
 * Potential's lines in a block of their own. The layout and the numbers are ours; nothing of MapleStory's is copied.
 */
export function statLineHtml(item, k, total, flame) {
  const S = STATS[k] || { label: k }, pct = S.pct ? '%' : '';
  const base = (itemStats(Object.assign({}, item, { plus: 0, stars: 0, flames: [] }))[k]) || 0;
  const fl = flame && flame.v ? flame.v : 0, up = Math.max(0, total - base - fl);
  const parts = fl || up ? ` <span class="ms-parts">(${base}${pct}${fl ? ` <i class="ms-flame" style="color:${FLAME_COLORS[flame.t]}" title="From its flames (tier ${flame.t})">+${fl}${pct}</i>` : ''}${up ? ` <i class="ms-up" title="From its upgrades (+${item.plus || 0}${item.stars ? `, ${item.stars} star${item.stars > 1 ? 's' : ''}` : ''})">+${up}${pct}</i>` : ''})</span>` : '';
  if (!base && fl && !up) return `<span class="ms-k">${S.label}</span> <span class="ms-c">:</span> <b class="ms-v" style="color:${FLAME_COLORS[flame.t]}" title="All of it from its flames (tier ${flame.t})">+${total}${pct}</b>`; // (a line its flames alone give)
  return `<span class="ms-k">${S.label}</span> <span class="ms-c">:</span> <b class="ms-v">${total > 0 ? '+' : ''}${total}${pct}</b>${parts}`;
}
export function starRowHtml(item) {
  const n = Math.max(0, Math.min(TT_MAX_STARS, item.stars || 0));
  return `<div class="ms-stars" title="${n} of ${TT_MAX_STARS} stars (the anvil)">${'★'.repeat(n)}<i>${'★'.repeat(TT_MAX_STARS - n)}</i></div>`;
}
export function potBlockHtml(item) {
  if (!canPotential(item)) return '';
  const pot = item.pot, G = pot ? POT_GRADES[pot.g] : null;
  if (!pot || !G || !Array.isArray(pot.l) || !pot.l.length) return '<div class="tt-pot none"><div class="tt-pot-h"><span class="pot-badge">?</span>Bonus Lines</div><div class="x-detail">None yet. A prism gives it three lines (Inventory, the Bonus Lines tab).</div></div>';
  return `<div class="tt-pot" style="--pc:${G.color}"><div class="tt-pot-h"><span class="pot-badge">${G.name[0]}</span>Bonus Lines <span class="pot-grade">${G.name}</span></div>${pot.l.map(([id, v]) => `<div class="pot-l">${POT_LINES[id] ? POT_LINES[id].text(v) : id}</div>`).join('')}</div>`;
}

/** Tooltip for an item. `compareTo` adds the "if you equip this" section. */
export function itemTooltip(item, compareTo, worked = null) {
  const rarity = RARITIES[item.rarity];
  const stats = itemStats(item);
  const keys = Object.keys(stats);
  const pic = paintedIcon(item, item.effect && EFFECTS[item.effect] && !EFFECTS[item.effect].unique ? gearSpecNow() : null); // (1.7) the item's picture beside its name, as a shop would show it
  // (2.6.8) a piece of the new gear leads with its level; its flames are stars (rarity's name was "Immortal Bow")
  const v5 = item.rv === 5 && !item.eternal;
  const verdict = v5 ? pieceVerdict(item) : null;
  // (2.62.0) a line for each fact, with its picture. Ko Ko, 26 December 2026: "the level and gear score also being squished together, rather than their own separate lines with suitable icons"
  const fact = (ic, what, v = '') => `<div>${ic}<span>${what}</span>${v !== '' ? `<b>${v}</b>` : ''}</div>`, score = Math.round(itemScore(item, gearClassNow(), gearSpecNow())).toLocaleString('en-US');
  const meta = `<div class="tt-facts">${v5 ? fact(statIcon('level'), item.starter ? `Starter ${itemTypeName(item).toLowerCase()}` : itemTypeName(item)) + (item.boss ? fact(statIcon('boss'), 'From a boss') : '') + (CLASSES[item.alt] && item.alt !== gearClassNow() ? fact(statIcon('allStat'), `Suits ${/^[AEIOU]/.test(CLASSES[item.alt].name) ? 'an' : 'a'} ${CLASSES[item.alt].name}`) : '')
    : fact(statIcon('allStat'), `${rarity.name} ${itemTypeName(item)}`) + fact(statIcon('level'), 'Item level', item.ilvl)}${fact(statIcon('power'), 'Gear score', score)}</div>`;
  const potG = v5 && item.pot && POT_GRADES[item.pot.g] ? POT_GRADES[item.pot.g] : null;
  let html = `${v5 && !item.starter ? starRowHtml(item) : ''}<div class="tt-head">${pic || v5 ? `<div class="tt-left">${pic ? `<span class="tt-pic">${pic}</span>` : ''}${v5 && !item.starter ? lvBadge(item, 'big') : ''}</div>` : ''}<div><div class="tt-name">${v5 && !item.starter ? String(itemName(item)).replace(/\s*★+/g, '') : itemName(item)}</div>${potG ? `<div class="tt-grade" style="color:${potG.color}">(${potG.name} item)</div>` : ''}${meta}${v5 && !item.starter ? `<div class="tt-flames">Flames ${flameStarsHtml(item)} <span>${FLAME_GRADES[Math.min(6, item.rarity || 0)]}</span></div>` : ''}</div></div>`;
  if (verdict) html += `<div class="tt-verdict ${verdict.cls}">${verdict.text}</div>`;
  if (item.eternal) html += eternalHead(item) + eternalPassives(item); // (0.75.1) its passives first, where they are seen
  const fl = item.rv === 5 ? flameParts(item) : {}; // (14 Dec) flames: their part of each stat, as a "+" in its tier's colour
  keys.forEach((k, i) => {
    const ench = item.enchantKey === k ? ' <span class="tt-ench" title="Reforged: only this line can be reforged again">✦</span>' : '';
    const F = fl[k] && fl[k].v ? fl[k] : null;
    const plus = F ? ` <span class="it-flame" style="color:${FLAME_COLORS[F.t]}" title="Flames: +${F.v} (tier ${F.t})">(+${F.v})</span>` : '';
    if (v5) html += `<div class="tt-stat ms${i === 0 ? ' main' : ''}">${statIcon(k)}${statLineHtml(item, k, stats[k], F)}${ench}</div>`; // (2.20.0) "STR : +75 (60 +15)"
    else html += `<div class="tt-stat${i === 0 ? ' main' : ''}${item.eternal ? ' et' : ''}${item.eternal && lineTier(item, k) === 7 ? ' et-top' : ''}">${rollPip(item, k)}${formatStat(k, stats[k])}${plus}${ench}</div>`;
  });
  if (item.eternal) {
    // (0.75) every stat, at ten times a made Immortal's; the speeds have a ceiling
    const cap = CONFIG.ETERNAL_GEAR_CAP;
    html += `<div class="tt-as x-detail">At least ten times a made Immortal's every line. Gear limits with Eternal on: Attack Speed +${cap.as}%, Move Speed +${cap.ms}%, Haste ${cap.haste}, Crit ${cap.crit}%.</div>`;
  }
  if (v5) html += potBlockHtml(item); // (2.20.0) the Potential's lines, in a block of their own
  if (v5) html += pieceSetHtml(item); // (2.6.8) the level's set
  if (item.set && SETS[item.set]) {
    // A set piece (0.29): its set's bonuses, lit when enough pieces are worn.
    const set = SETS[item.set];
    const n = setsWorn[item.set] || 0;
    html += `<div class="tt-set"><b>${set.name} set</b> &middot; ${SPECS[set.spec] ? SPECS[set.spec].name : ''} &middot; ${n} of 4 worn<div class="${n >= 2 ? 'on' : ''}">(2) ${set.two.desc}</div><div class="${n >= 4 ? 'on' : ''}">(4) ${set.four.desc}</div></div>`;
  }
  if (item.effect && EFFECTS[item.effect]) {
    const k = starPotency(item); // (0.65) the passive grows with the stars; (0.67) its numbers worked out, the grown ones in gold
    const fx = effectFor(item.effect, item.cls || gearClassNow(), gearSpecNow(), k, true);
    const as = fx.spec && SPECS[fx.spec] ? `<div class="tt-as x-detail">As ${an(SPECS[fx.spec].name)}. An Immortal's effect follows the subclass you play.</div>` : !EFFECTS[item.effect].unique && !gearSpecNow() ? '<div class="tt-as x-detail">From level 15 its effect becomes your subclass\'s own.</div>' : '';
    const pot = k > 1 ? `<div class="tt-as pot-note x-detail">${'★'.repeat(item.stars)} The numbers in gold have grown with its stars (${Math.round(k * 100)}% of the passive at one).</div>` : '';
    html += `<div class="tt-effect"><b>${fx.name}</b> ${fx.desc}${pot}${as}</div>`;
  }
  // (0.61.2) what the item is, and for an Immortal, its story
  const lore = itemLore(item, item.effect && EFFECTS[item.effect] ? effectFor(item.effect, item.cls || gearClassNow(), gearSpecNow()) : null);
  if (lore.text) html += `<div class="tt-lore ${lore.kind} x-detail">${lore.text}</div>`;
  if (compareTo && compareTo !== item) {
    const other = itemStats(compareTo);
    let diff = '';
    for (const k of STAT_KEYS) {
      const d = (stats[k] || 0) - (other[k] || 0);
      if (d !== 0) diff += `<div class="${d > 0 ? 'plus' : 'minus'}">${formatStat(k, d)}</div>`;
    }
    if (compareTo.effect && compareTo.effect !== item.effect) diff += `<div class="minus">Loses ${effectFor(compareTo.effect, compareTo.cls || gearClassNow(), gearSpecNow()).name}</div>`;
    const dp = Math.round(itemScore(item, gearClassNow(), gearSpecNow()) - itemScore(compareTo, gearClassNow(), gearSpecNow()));
    const cpL = cpLine(item);
    html += `<div class="tt-diff"><b>Compared with yours</b>${diff || '<div>No change</div>'}${cpL ? cpL : `<div class="${dp >= 0 ? 'plus' : 'minus'}">${dp >= 0 ? '+' : ''}${dp} gear score</div>`}</div>`; // (2.12.2) Combat Power decides (the arrow follows it); the gear score only where it cannot be worked out
    if (outworkedProbe && outworkedProbe(item)) html += '<div class="tt-worked"><b>The one you wear will pass it.</b> It is of a higher level and has not been worked yet: at the Anvil it becomes the better one, so "Equip every upgrade" leaves it on.</div>';
    // (2.24.1) what the Anvil would make of it: said in the piece's own tooltip, where the comparison just called it weaker
    if (worked) {
      // (2.25.1) the first + at which it passes what is worn comes first: that is the price of changing over
      const n = (v) => v.toLocaleString(), pc = (g) => `${Math.max(0.1, Math.round(g * 1000) / 10)}%`, ev = worked.even;
      const full = `At +${worked.plus}${(compareTo.plus || 0) === worked.plus ? ', as the one you wear is' : ''}: Combat Power <b>+${pc(worked.gain)}</b>${ev && ev.plus < worked.plus ? ` (${n(worked.gold)} gold and ${n(worked.scrap)} scrap in all)` : ''}.`;
      const body = !(worked.gain > 0.0005) ? `At +${worked.plus}, piece for piece the better one. Alone it breaks your set of five, so it pays with a second piece of its level. The Anvil asks ${n(worked.gold)} gold and ${n(worked.scrap)} scrap for it.`
        : ev && ev.plus < worked.plus ? `It passes the one you wear at <b>+${ev.plus}</b>: the Anvil asks ${n(ev.gold)} gold and ${n(ev.scrap)} scrap to there. ${full}`
        : `${full} The Anvil asks ${n(worked.gold)} gold and ${n(worked.scrap)} scrap for it.`;
      html += `<div class="tt-worked"><b>Worth working at the Anvil.</b> ${body} Wear it first: the Anvil works what you wear.</div>`;
    }
  } else if (!compareTo && powerProbe && powerProbe.empty(item)) {
    html += `<div class="tt-diff">${cpLine(item)}</div>`;
  }
  if (item.gift) html += '<div class="tt-gift">A gift from a friend: yours to use. It cannot be passed on.</div>'; // (0.58)
  const dust = dustValue(item);
  if (item.locked) html += `<div class="tt-lock">${LOCK_SVG} Locked<span class="x-detail">: never scrapped, fed, traded, dropped or used to ascend. Alt+click (or Lock mode) to unlock</span>.</div>`; // (0.75.2)
  if (!item.eternal) html += `<div class="tt-desc">Scraps for ${scrapValue(item)} scrap${dust ? ` and ${dust} Wishdust` : ""}</div>`; // (0.71) an Eternal is never scrapped
  if (html.includes('x-detail')) html += '<div class="tt-more x-simple">Hold <kbd>Shift</kbd> for more</div>'; // (1.12.8)
  return html;
}

/** (0.71) An Eternal's level, its experience, and what it is. */
function eternalHead(item) {
  const lv = item.level || 1;
  const max = lv >= ETERNAL.maxLevel;
  const need = max ? 0 : ETERNAL.xpFor(lv);
  const pct = max ? 100 : Math.round(((item.xp || 0) / need) * 100);
  return `<div class="tt-eternal">Level <b>${lv}</b> of ${ETERNAL.maxLevel}${max ? '' : ` &middot; ${Math.round(item.xp || 0)} / ${need} to the next`}<div class="et-xp"><i style="width:${pct}%"></i></div><small class="x-detail">Soulbound: never traded, scrapped or lost. Grows by Feeding.</small></div>`;
}
/** (0.71) An Eternal's passives, open and still to open. */
function eternalPassives(item) {
  let html = `<div class="tt-effect eternal"><div class="et-ptitle">Passives &middot; strongest on bosses, half on the rest</div>`;
  for (const ps of item.passives || []) html += `<div><b>${ETERNAL_PASSIVES[ps.key] ? ETERNAL_PASSIVES[ps.key].name : ps.key}</b> ${passiveText(ps, item, true)}</div>`;
  const next = nextSlotAt(item);
  if (next) html += `<div class="et-locked">Another passive at level ${next}.</div>`;
  return html + '</div>';
}

/** A small mark in the colour of how well a line rolled (0.43): Common for a low roll, Immortal for the best. */
export function rollPip(item, key) {
  const q = rollQuality(item, key);
  const tier = rollTier(q, !!item.eternal);
  const t = RARITIES[tier];
  // an Immortal roll shimmers like Immortal gear (0.43.1); (0.75.3) an Eternal one, on Eternal gear, burns white and red
  const cls = tier === 7 ? ' eter' : tier === 6 ? ' imm' : '';
  return `<span class="roll-pip${cls}" style="--tier:${t.color}" title="${t.name} roll: ${Math.round(q * 100)}% of the way to the best this line can be"></span>`;
}

/** "Combat Power +123 (Might +200, Resolve −77)" for wearing this item, when the gear drawer can work it out. */
function cpLine(item) {
  if (!powerProbe) return '';
  const r = powerProbe.with(item);
  if (!r) return '';
  const now = powerProbe.now;
  const d = r.cp - now.cp;
  return `<div class="tt-cp ${d >= 0 ? 'plus' : 'minus'}">Combat Power ${signed(d)} <span style="opacity:.75;font-weight:400"><span class="x-detail">(Might ${signed(r.might - now.might)}, Resolve ${signed(r.resolve - now.resolve)})</span></span></div>`;
}

/** A square item tile. */
const pct = (x) => `${Math.round(x * 100)}%`;
/** Where each pouch keepsake comes from: worked out from the game's own tables (sim/sources.js). */
const miscSources = (id) => sourcesOf(id);
/** (2.66.0) What the pouch holds that does something when double-clicked: shown in the Use tab. */
const DO_IDS = ['sigil', 'apScroll', 'glass'];
function miscTooltip(id, n, act = '') {
  const m = MISC[id], from = miscSources(id);
  // (2.66.0) Ko Ko, 26 Dec 2026: "Try to keep things simple first, with a detailed explaination option if necessary": what it does, and the rest while Shift is held (or in the Detailed view)
  return `<div class="tt-name">${m.name}</div><div class="tt-meta">You have ${n.toLocaleString()}</div><div class="tt-desc">${m.desc}</div>${act}`
    + `<div class="x-detail">${m.more ? `<div class="tt-desc">${m.more}</div>` : ''}${from.length ? `<div class="tt-from"><b>Where to find more</b><ul>${from.map((s) => `<li>${s}</li>`).join('')}</ul></div>` : ''}</div>`
    + (m.more || from.length ? '<div class="tt-more x-simple"><kbd>Shift</kbd> more</div>' : '');
}

// (0.62.1) What the gear window's wallet shows: each resource, its icon, what it is for, and where it comes from.
/** (1.12.7) A wallet figure short enough for one row of chips: 8,151 · 63.2K · 6.33M · 2.29B (the full one is on hover). */
function shortNum(n) {
  n = Math.floor(n || 0);
  if (n < 10000) return n.toLocaleString();
  for (const [v, s] of [[1e12, 'T'], [1e9, 'B'], [1e6, 'M'], [1e3, 'K']]) {
    if (n >= v) {
      const x = n / v;
      return (x >= 100 ? Math.floor(x) : x >= 10 ? Math.floor(x * 10) / 10 : Math.floor(x * 100) / 100) + s;
    }
  }
  return String(n);
}

const WALLET = [
  { key: 'gold', name: 'Gold', color: '#ffd24a', shared: true,
    icon: '<circle cx="12" cy="12" r="8"/><path d="M12 7.5v9M9.5 9.5c.6-1 1.6-1.4 2.6-1.4 1.5 0 2.4.8 2.4 1.8 0 2.4-5 1.4-5 4 0 1 1 1.8 2.6 1.8 1 0 2-.5 2.6-1.4"/>', },
  { key: 'tickets', name: 'Shards', color: '#9fe8ff', shared: true,
    icon: '<path d="M12 3l5 6-5 12-5-12z"/><path d="M7 9h10M12 3v18"/>', },
  { key: 'scrap', name: 'Scrap', color: '#c9c4b0', kept: true,
    icon: '<path d="M12 4l1.6 2.8 3.2-.6.4 3.2 2.8 1.6-1.6 2.8 1.6 2.8-2.8 1.6-.4 3.2-3.2-.6L12 20l-1.6-2.8-3.2.6-.4-3.2-2.8-1.6L5.6 12 4 9.2l2.8-1.6.4-3.2 3.2.6z"/><circle cx="12" cy="12" r="3"/>', },
  { key: 'dust', name: 'Wishdust', color: '#e7c6ff', kept: true,
    icon: '<path d="M12 3v5M12 16v5M3 12h5M16 12h5"/><path d="M12 9.5l.8 1.7 1.7.8-1.7.8-.8 1.7-.8-1.7-1.7-.8 1.7-.8z"/><circle cx="18.5" cy="5.5" r="1"/><circle cx="5.5" cy="18.5" r="1"/>', },
  { key: 'keys', name: 'Warden keys', color: '#ffb070', kept: true,
    icon: '<circle cx="8" cy="12" r="4"/><path d="M12 12h9M18 12v3M21 12v2"/>', },
  { key: 'essence', name: 'Echo Essence', color: '#b8a8ff', kept: true, rebirth: true,
    icon: '<path d="M12 4c4.4 0 8 3.6 8 8s-3.6 8-8 8"/><path d="M12 8c2.2 0 4 1.8 4 4s-1.8 4-4 4"/><circle cx="12" cy="12" r="1.2"/><path d="M12 4C7.6 4 4 7.6 4 12"/>', },
];
function walletTooltip(w, n) {
  const kept = w.shared ? 'Shared by every hero on the account' : '';
  return `<div class="tt-name" style="color:${w.color}">${w.name}</div><div class="tt-meta">${n.toLocaleString()}${kept ? ` · ${kept}` : ''}</div>` +
    `<div class="tt-from"><b>What it is for</b><ul>${usesOf(w.key).map((u) => `<li>${u}</li>`).join('')}</ul></div>` +
    `<div class="tt-from"><b>Where to find more</b><ul>${sourcesOf(w.key).map((u) => `<li>${u}</li>`).join('')}</ul></div>`;
}

/** (0.62) Ask before rerolling an Immortal-tier line (on unless turned off; kept in this browser). */
/** (0.81.6) The auto-roller's choices, per slot, kept in this browser. */
function loadAutoRoll() {
  try {
    const v = JSON.parse(localStorage.getItem('afterwish.autoroll') || '{}');
    return v && typeof v === 'object' ? v : {};
  } catch {
    return {};
  }
}
function storeAutoRoll(v) {
  try {
    localStorage.setItem('afterwish.autoroll', JSON.stringify(v));
  } catch {
    /* private mode: kept for this visit only */
  }
}

function guardImmortal() {
  try {
    return localStorage.getItem('afterwish-guard-immortal') !== '0';
  } catch {
    return true;
  }
}
function setGuardImmortal(on) {
  try {
    localStorage.setItem('afterwish-guard-immortal', on ? '1' : '0');
  } catch {}
}

const FLAME_SVG = '<svg viewBox="0 0 24 24"><path d="M12.500 2.500c.6 4.200 5.500 5.600 5.500 11a6 6 0 0 1-12 0c0-2.600 1.500-4 2.700-5.300.1 2 .9 2.700 1.700 2.900 1.200-2.300.4-5.800 2.100-8.600z" fill="currentColor"/></svg>';
// (0.75.2) a small padlock for locked gear
export const LOCK_SVG = '<svg viewBox="0 0 24 24"><path d="M7 10V7a5 5 0 0 1 10 0v3" fill="none" stroke="currentColor" stroke-width="2.4"/><rect x="4.5" y="10" width="15" height="11" rx="2" fill="currentColor"/></svg>';

export function itemCell(tooltip, item, { button = false, compareTo = null, upgrade = false, worked = null } = {}) {
  const el = document.createElement(button ? 'button' : 'div');
  if (button) el.type = 'button';
  el.className = 'cell' + (item ? ' filled' : '') + (item && RARITIES[item.rarity].effect ? ' immortal' : '') + (item && item.eternal ? ' eternal' : '');
  if (item) {
    const color = RARITIES[item.rarity].color;
    el.style.setProperty('--rarity', color);
    const imm = item.eternal ? 'eternal' : !!RARITIES[item.rarity].effect;
    el.innerHTML = `${gearIcon(item)}<span class="lvl ${lvState(item)}">${item.eternal ? `L${item.level || 1}` : lvNum(item)}</span>${item.plus ? `<span class="plus">+${item.plus}</span>` : ''}${upgrade ? '<span class="arrow">▲</span>' : worked ? '<span class="arrow anvil" title="Better once worked at the Anvil">▲</span>' : ''}${imm === true ? '<span class="imm-star" aria-hidden="true">✦</span>' : item.eternal ? '<span class="imm-star et" aria-hidden="true">✧</span>' : ''}${item.locked ? `<span class="lock-mark" aria-hidden="true">${LOCK_SVG}</span>` : ''}`;
    if (item.locked) el.classList.add('kept');
    el.addEventListener('mouseenter', () => tooltip.show(itemTooltip(item, compareTo, worked), el, color, imm));
    el.addEventListener('mouseleave', () => tooltip.hide());
    if (button) el.setAttribute('aria-label', `${itemName(item)}, ${RARITIES[item.rarity].name} ${itemTypeName(item)}${upgrade ? ', upgrade' : worked ? ', an upgrade once worked at the Anvil' : ''}`);
  }
  return el;
}

export class Inventory {
  /**
   * @param {object} tooltip   shared Tooltip
   * @param {function} send    send(command) -> applies a command to the world
   */
  /**
   * @param {object} keep  { get: () => rarity indices never to bulk-scrap, set: (list) => void }
   */
  constructor(tooltip, send, keep, trade = {}) {
    this.trade = trade; // { offered(): Set of item ids | null, toggle(id), party(): bool } (0.25)
    this.tooltip = tooltip;
    this.send = send;
    this.keep = keep || { get: () => [], set: () => {} };
    $('btn-scrap').addEventListener('click', () => this.send({ type: 'scrap', keep: this.keep.get() }));
    $('btn-equip-all').addEventListener('click', () => this.send({ type: 'autoEquip' })); // (0.61.9)
    $('btn-lock-mode').addEventListener('click', () => {
      this.lockMode = !this.lockMode; // (0.75.2) while on, a click on a bag item locks or unlocks it
      if (this.world) this.render(this.world);
    });
    // (0.74.1) Eternal gear in a tab of its own
    this.tab = 'gear';
    this.armoryUi = { hero: null, piece: null, slot: null }; // (0.82) the Armory's choices
    this.loomUi = {}; // (1.10)
    this.onTryOn = null; // (1.10) set by main: show a cosmetic on the hero for a while
    this.onTab = null; // (1.10) set by main: told which tab is open (the camera frames the hero for Cosmetics)
    this.onFlames = null; // the optional tutorial starts only when the player opens a flame panel
    this.cosUi = { tryOn: (kind, id) => { this.trying = kind ? { kind, id } : null; if (this.onTryOn) this.onTryOn(kind, id); if (this.world) this.render(this.world); }, trying: () => this.trying, redraw: () => { for (const ms of [150, 700]) setTimeout(() => { if (this.world && this.tab === 'cosmetics') this.render(this.world); }, ms); } }; // (online, the change comes back a moment later)
    this.potUi = { lock: {} }; // (1.17) which line is kept, piece by piece
    for (const [id, tab] of [['tab-gear', 'gear'], ['tab-eternal', 'eternal'], ['tab-heroes', 'heroes'], ['tab-loom', 'loom'], ['tab-cos', 'cosmetics'], ['tab-forge', 'forge'], ['tab-pot', 'potential'], ['tab-kin', 'kin']]) {
      $(id).dataset.tab = tab;
      $(id).addEventListener('click', () => {
        this.tab = tab;
        if (this.world) this.render(this.world);
      });
    }
    this.wireTabStrip();
    // (0.75.3) Auto-scrap new gear up to a rarity (Ancient at most), saved on the hero. (1.3.2) Never a rarity ticked
    // under Never scrap; and Custom: every rarity that is not ticked there
    const as = $('auto-scrap');
    as.innerHTML = '<option value="">Off</option>' + RARITIES.slice(0, 6).map((r, i) => `<option value="${i}">${i ? `${r.name} and below` : 'Common only'}</option>`).join('') + '<option value="custom">Custom: all not ticked above</option>';
    as.addEventListener('change', () => {
      const custom = as.value === 'custom';
      const v = as.value === '' ? null : custom ? 5 : Number(as.value);
      const kept = new Set(this.keep.get());
      if (v != null) {
        const n = this.world ? this.world.player.bag.filter((it) => it && !it.locked && !it.set && it.rarity <= v && !kept.has(it.rarity) && itemScore(it, gearClassNow(), gearSpecNow()) <= itemScore(this.world.player.equipped[it.slot], gearClassNow(), gearSpecNow())).length : 0;
        const what = custom ? 'every rarity not ticked under Never scrap' : `${RARITIES[v].name}${v ? ' and below' : ''}`;
        if (n && !window.confirm(`Auto-scrap ${what}: this also scraps the ${n} piece${n > 1 ? 's' : ''} like that in your gear box now (not upgrades, set pieces, locked ones, or rarities ticked under Never scrap). Go ahead?`)) {
          if (this.world) this.render(this.world);
          return;
        }
      }
      this.send({ type: 'autoScrap', to: v, keep: [...kept], custom });
    });
    // One toggle per rarity from Rare up: kept items stay in the bag even when they are worse.
    const root = $('keep-rarities');
    RARITIES.forEach((r, i) => {
      if (i < 2 || r.eternal) return; // (0.71) an Eternal is never in the gear box
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'keep-chip';
      b.dataset.rarity = i;
      b.textContent = r.name;
      b.style.setProperty('--rc', r.color);
      b.addEventListener('click', () => {
        const list = new Set(this.keep.get());
        if (list.has(i)) list.delete(i);
        else list.add(i);
        this.keep.set([...list].sort());
        if (this.world) this.render(this.world);
      });
      root.appendChild(b);
    });
  }

  /** Rebuild the whole drawer from the current world state. */
  /** (1.99) Under a tab: how many slots it has of the most it can, and the button that opens more. `tab`: 'gear' or 'use'. */
  bagMore(world, tab) {
    const p = world.player, el = $(tab === 'gear' ? 'bag-more' : 'use-more');
    if (!el) return;
    const size = tab === 'gear' ? world.bagSize() : useSlots(p), plus = (tab === 'gear' ? p.bagPlus : p.usePlus) || 0;
    const have = useCount(p, 'token'), full = plus >= BAG_PLUS_MAX, most = size - plus + BAG_PLUS_MAX;
    el.innerHTML = `<span class="bm-size"><b>${size}</b> of ${most} slots</span>`
      + (full ? '<span class="bm-note">Every slot is open.</span>'
        : `<button type="button" class="${have ? 'primary is-trade' : 'ghost'} bm-add">Add ${BAG.per} slots <span class="bm-cost">${goodImg('bagToken') || ''} ${BAG.cost[tab]}</span></button><span class="bm-note">You have ${have}</span>`);
    const b = el.querySelector('.bm-add');
    if (b) b.addEventListener('click', () => this.bagAsk(tab));
    // the slots not open yet ask the same
    for (const c of $(tab === 'gear' ? 'bag' : 'use-slots').querySelectorAll('.cell.locked')) {
      c.title = `Open ${BAG.per} more slots`;
      c.addEventListener('click', () => this.bagAsk(tab));
    }
  }

  /**
   * (2.66.0) Before a token is spent. Ko Ko, 26 Dec 2026: "there should be a confirmation page to ensure no accidental use of their precious tokens. Also click the locked gear slots
   * should open the confirmation". `this.confirm`: the game's own window (main.js confirmModal).
   */
  bagAsk(tab) {
    const world = this.world, p = world && world.player;
    if (!p || world.trial) return;
    const cost = BAG.cost[tab], have = useCount(p, 'token'), size = tab === 'gear' ? world.bagSize() : useSlots(p), name = tab === 'gear' ? 'Gear' : 'Use';
    this.tooltip.hide();
    if (have < cost) {
      this.confirm({ title: 'You need a Bag Expansion Token', html: `<p>One opens ${BAG.per} more slots, for good.</p><p>Crake, in Haven, trades them for shards. A festival's stall sells them, and each new job gives one.</p>`, ok: 'All right', cancel: 'Close', onOk: () => {} });
      return;
    }
    this.confirm({
      title: `Open ${BAG.per} more ${name} slots?`,
      html: `<div class="bag-ask">${goodImg('bagToken') || ''}<p>This uses <b>${cost} Bag Expansion Token</b>. You have ${have}.</p><p>Your ${name} tab goes from <b>${size}</b> slots to <b>${size + BAG.per}</b>, for good.</p></div>`,
      ok: 'Use the token',
      onOk: () => this.send({ type: 'bagExpand', tab }),
    });
  }

  /**
   * (1.94) The bag's Use tab. (1.99) Drawn as the gear tab is: a grid of slots, a kind to a slot (stacked), the empty
   * ones, and the next two rows a Bag Expansion Token would open, crossed out. (1.100) Click a potion to put it on its
   * key (health on 1, mana on 2; right-click an elixir for 2); Shift-click throws the stack away.
   * (2.66.0) Ko Ko, 26 Dec 2026: "if you can double click to consume the items, it should go under use rather than etc tab ... Actually cubes should also be under use ... Also use
   * items should be double click to consume always, so prevent accidental uses". So whatever does something is here (`KEEPS`: those take no slot), and a double-click does it.
   */
  renderUse(world) {
    const p = world.player, box = $('use-slots');
    if (!box) return;
    if (!this.bagTabBound) {
      this.bagTabBound = true;
      const show = (tab) => {
        this.bagTab = tab;
        for (const [id, on] of [['bag', tab === 'gear'], ['bag-more', tab === 'gear'], ['gear-tools', tab === 'gear'], ['usebag', tab === 'use'], ['etcbag', tab === 'etc']]) $(id).classList.toggle('hidden', !on);
        for (const t of ['gear', 'use', 'etc']) { const on = t === tab; $('bagtab-' + t).classList.toggle('on', on); $('bagtab-' + t).setAttribute('aria-selected', on ? 'true' : 'false'); }
      };
      for (const t of ['gear', 'use', 'etc']) $('bagtab-' + t).addEventListener('click', () => show(t));
    }
    const slots = useSlots(p), all = p.use || [], list = all.filter((s) => !(USE[s.id] && USE[s.id].etc));
    $('use-count').textContent = `${list.length} / ${slots}`;
    const cells = [];
    // what is kept without a slot of its own: Lucky Stars, the reset scroll and glass, the prisms
    const kept = [...DO_IDS.filter((id) => (p.misc && p.misc[id]) > 0).map((id) => ({ id, n: p.misc[id], color: MISC[id].color, name: MISC[id].name })), ...Object.keys(CUBES).filter((id) => cubeCount(p, id) > 0).map((id) => ({ id, n: cubeCount(p, id), color: CUBES[id].color, name: CUBES[id].name, cube: true }))];
    for (const t of kept) cells.push(`<button type="button" class="cell use-cell etc-cell has" data-do="${t.id}" style="--c:${t.color}" aria-label="${t.name}, ${t.n}">${goodImg(t.id, '', t.name) || `<b class="etc-word">${t.name.slice(0, 2)}</b>`}<span class="use-n">${shortNum(t.n)}</span></button>`);
    const k1 = slotKind(p, 'hp'), k2 = slotKind(p, 'mp');
    const locked = Math.min(BAG.per * 2, BAG.max - slots);
    for (let i = 0; i < slots + locked; i++) {
      const s = list[i];
      if (s && USE[s.id]) {
        const key = s.id === k1 && s.id === k2 ? '1 2' : s.id === k1 ? '1' : s.id === k2 ? '2' : ''; // (1.100) the key that drinks this kind now
        cells.push(`<button type="button" class="cell use-cell has${key ? ' belt' : ''}" data-use="${i}" style="--c:${USE[s.id].color}" aria-label="${USE[s.id].name}, ${s.n}${key ? `, on key ${key}` : ''}">${goodImg(s.id) || `<i class="use-ico${USE[s.id].glyph ? ' g-' + USE[s.id].glyph : ''}" aria-hidden="true">${USE[s.id].open ? useArt(s.id) : ''}</i>`}${key ? `<span class="use-key">${key}</span>` : ''}<span class="use-n">${s.n}</span></button>`);
      }
      else if (i < slots) cells.push('<span class="cell use-cell" aria-label="An empty slot"></span>');
      else cells.push('<span class="cell locked" aria-label="A locked slot"></span>');
    }
    box.innerHTML = cells.join('');
    this.bagMore(world, 'use');
    for (const el of box.querySelectorAll('[data-do]')) {
      const t = kept.find((o) => o.id === el.dataset.do), what = t.cube ? 'Double-click to use it on a piece' : t.id === 'sigil' ? 'Double-click to use one' : 'Double-click to reset';
      const act = `<div class="tt-act">${what}</div>`;
      el.addEventListener('mouseenter', () => this.tooltip.show(t.cube ? `<div class="tt-name">${t.name}</div><div class="tt-meta">You have ${t.n}</div><div class="tt-desc">${CUBES[t.id].desc || 'Rolls a piece\'s Bonus Lines again.'}</div>${act}` : miscTooltip(t.id, t.n, act), el));
      el.addEventListener('mouseleave', () => this.tooltip.hide());
      el.addEventListener('dblclick', () => {
        this.tooltip.hide();
        if (t.cube) { this.potUi.cube = t.id; this.tab = 'potential'; this.render(this.world); } else if (t.id === 'sigil') this.send({ type: 'luckUse' }); else if (this.onReset) this.onReset(t.id);
      });
    }
    for (const el of box.querySelectorAll('.use-cell[data-use]')) {
      const s = list[Number(el.dataset.use)], i = all.indexOf(s), U = USE[s.id];
      const hp = HP_IDS.includes(s.id), mp = MP_IDS.includes(s.id);
      el.addEventListener('click', (ev) => {
        if (ev.detail > 1) return; // (the second click of two)
        if (ev.shiftKey) { if (!U.cash && !U.open) this.send({ type: 'useDrop', index: i }); return; }
        if (hp) this.send({ type: 'potionSlot', id: s.id, slot: 1 });
        else if (mp) this.send({ type: 'potionSlot', id: s.id, slot: 2 });
      });
      el.addEventListener('contextmenu', (ev) => { ev.preventDefault(); if (mp) this.send({ type: 'potionSlot', id: s.id, slot: 2 }); });
      const how = hp && mp ? 'Click: drink it with key 1. Right-click: with key 2.' : hp ? 'Click: drink it with key 1.' : mp ? 'Click: drink it with key 2.' : '';
      const twice = hp || mp ? 'Double-click to drink one now' : '';
      el.addEventListener('mouseenter', () => this.tooltip.show(`<div class="tt-name" style="color:${U.color}">${U.name}</div><div class="tt-meta">${s.n} of ${U.stack} in this slot</div><div class="tt-desc">${hp || mp ? useSays(s.id) : U.desc}</div>${how ? `<div class="tt-meta">${how}</div>` : ''}${twice ? `<div class="tt-act">${twice}</div>` : ''}`, el));
      el.addEventListener('mouseleave', () => this.tooltip.hide());
    }
    // two clicks on one thing: the first redraws the tab (it puts the potion on its key), so the pair is watched for on the box
    if (!box.dataset.twice) {
      box.dataset.twice = '1';
      box.addEventListener('dblclick', (ev) => {
        const el = ev.target.closest('[data-use]'), w = this.world;
        if (!el || ev.shiftKey || !w) return;
        const s = (w.player.use || []).filter((o) => !(USE[o.id] && USE[o.id].etc))[Number(el.dataset.use)], U = s && USE[s.id];
        if (!U) return;
        this.tooltip.hide();
        if (s.id === 'appearanceVoucher') this.cosUi.customize();
        else if (U.open) this.send({ type: U.open, id: s.id });
        else if (HP_IDS.includes(s.id)) this.send({ type: 'potion' });
        else if (MP_IDS.includes(s.id)) this.send({ type: 'manaPotion' });
      });
    }
  }

  /**
   * (2.56.0) The bag's Etc tab: everything that stacks and does nothing by itself (Ore, Sand, tokens, Fragments, Wishbloom), each in a slot of its own. Ko Ko, 25 December
   * 2026: "Pouch could be moved beside use just like maple (where it is called etc and has its own slots)". It has room for one of every kind, so it never fills.
   */
  renderEtc(world) {
    const p = world.player, box = $('etc-slots');
    if (!box) return;
    const list = [...USE_IDS.filter((id) => USE[id].etc && useCount(p, id) > 0).map((id) => ({ id, n: useCount(p, id), color: USE[id].color, name: USE[id].name, use: true })), ...MISC_IDS.filter((id) => !DO_IDS.includes(id) && (p.misc && p.misc[id]) > 0).map((id) => ({ id, n: p.misc[id], color: MISC[id].color, name: MISC[id].name }))];
    $('etc-count').textContent = String(list.length);
    const size = Math.max(40, Math.ceil(list.length / 8) * 8);
    box.innerHTML = '';
    for (let i = 0; i < size; i++) {
      const t = list[i], el = document.createElement(t ? 'button' : 'span');
      el.className = 'cell use-cell etc-cell' + (t ? ' has' : '');
      box.appendChild(el);
      if (!t) continue;
      el.type = 'button';
      el.dataset.misc = t.id;
      el.style.setProperty('--c', t.color);
      el.setAttribute('aria-label', `${t.name}, ${t.n}`);
      el.innerHTML = `${goodImg(t.id === 'token' ? 'bagToken' : t.id, '', t.name) || `<b class="etc-word">${t.name.slice(0, 2)}</b>`}<span class="use-n">${shortNum(t.n)}</span>`;
      el.addEventListener('mouseenter', () => this.tooltip.show(t.use ? `<div class="tt-name">${t.name}</div><div class="tt-meta">You have ${t.n}</div><div class="tt-desc">${USE[t.id].desc}</div>` : miscTooltip(t.id, t.n), el));
      el.addEventListener('mouseleave', () => this.tooltip.hide());
      if (t.id === 'token') el.addEventListener('dblclick', () => this.bagAsk('gear'));
    }
    $('etc-help').classList.toggle('hidden', !!list.length);
  }

  render(world) {
    this.world = world;
    const p = world.player;
    const keep = new Set(this.keep.get());
    for (const b of $('keep-rarities').children) b.setAttribute('aria-pressed', keep.has(Number(b.dataset.rarity)) ? 'true' : 'false');
    this.tooltip.hide();
    if (this.tab !== 'cosmetics' && this.trying) { this.trying = null; if (this.onTryOn) this.onTryOn(null); } // (1.12.10) a try-on ends with the tab
    this.wallet(world); // (0.62.1) gold, shards, scrap, Wishdust, keys and Echo Essence, each with an icon and its uses
    setsWorn = setCounts(p.equipped);
    setGearWearer(p); // (2.6.8)

    const eq = $('equipped');
    eq.innerHTML = ''; // (2.56.0) what to chase comes after the slots, folded
    for (const slot of SLOTS) {
      const item = p.equipped[slot];
      const row = document.createElement('div');
      row.className = 'eq-row';
      const cell = itemCell(this.tooltip, item);
      if (!item) {
        cell.innerHTML = gearIcon(slot);
        cell.style.opacity = 0.35;
      }
      // (1.102) a double-click takes the piece off: into the bag, the slot left empty
      if (item && item.id !== 'starter' && !world.trial) {
        cell.style.cursor = 'pointer';
        row.addEventListener('dblclick', (e) => { if (e.target.closest('button')) return; e.preventDefault(); this.tooltip.hide(); this.send({ type: 'unequip', slot }); });
      }
      const text = document.createElement('div');
      const v5 = item && item.rv === 5 && !item.eternal && !item.starter;
      text.innerHTML = item
        ? `<div class="eq-name${RARITIES[item.rarity].effect ? (item.eternal ? ' eternal' : ' immortal') : ''}" style="color:${RARITIES[item.rarity].color}">${String(itemName(item)).replace(/\s*★+/g, '')}</div><div class="eq-sub"><span>${SLOT_NAMES[slot]}</span>${v5 ? flameStarsHtml(item, true) : ''}</div>`
        : `<div class="eq-name none">${SLOT_NAMES[slot]}</div><div class="eq-sub"><span>Nothing worn</span></div>`;
      row.append(cell, text);
      const btns = document.createElement('div');
      btns.className = 'eq-btns';
      if (item && item.rarity === 6 && item.effect && !world.trial && (item.stars || 0) < 5) {
        // Ascending (0.31): a duplicate Immortal in the bag can be fed into this one.
        const dupAt = p.bag.findIndex((b) => b.rarity === item.rarity && b.effect === item.effect);
        if (dupAt >= 0) {
          const a = document.createElement('button');
          a.type = 'button';
          a.className = 'ghost tiny ench-btn ascend';
          a.textContent = `Ascend ★${(item.stars || 0) + 1}`;
          a.title = `Feed the duplicate ${itemName(p.bag[dupAt])} in your bag into this one: +10% to every stat and +20% to its passive per star, up to 5 stars (the passive twice as strong at 5). The duplicate is used up.`;
          a.addEventListener('click', () => this.send({ type: 'ascend', slot, index: dupAt }));
          btns.appendChild(a);
        }
      }
      if (item && item.eternal && !world.trial) {
        // (0.71) an Eternal comes off to its own place
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'ghost tiny ench-btn';
        b.textContent = 'Take off';
        b.title = 'Back to the Eternal panel (it is never put in the gear box)';
        b.addEventListener('click', () => this.send({ type: 'stowEternal', slot }));
        btns.appendChild(b);
      }
      if (item && !world.trial && item.rv === 5 && !item.starter) {
        // (14 Dec) Ko Ko: "no more rerolling each stat line": a piece's flames, rolled whole (Recasting Sand or Starfire);
        // its Potential on the Potential tab, with cubes
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'ghost tiny ench-btn';
        b.classList.add('icon-btn');
        b.setAttribute('aria-label', this.enchantSlot === slot ? 'Close the flames' : 'Flames');
        if (this.enchantSlot === slot) b.classList.add('on');
        b.innerHTML = FLAME_SVG;
        b.title = 'Roll this piece\'s bonus stats (its flames) again, all together: Recasting Sand or Starfire';
        b.addEventListener('click', () => {
          this.enchantSlot = this.enchantSlot === slot ? null : slot;
          this.reforgeKey = null;
          this.render(world);
          if (this.enchantSlot && this.onFlames) this.onFlames();
        });
        btns.appendChild(b);
      }
      if (item && !item.eternal && !world.trial) {
        // (0.75.2) lock what you wear, so it stays safe when it goes back to the gear box
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'ghost tiny ench-btn lock-btn' + (item.locked ? ' on' : '');
        b.classList.add('icon-btn'); b.setAttribute('aria-label', item.locked ? 'Unlock' : 'Lock'); b.innerHTML = LOCK_SVG;
        b.title = item.locked ? 'Locked: never scrapped, fed, traded or dropped. Click to unlock.' : 'Lock it: never scrapped, fed to an Eternal, traded or dropped by accident';
        b.addEventListener('click', () => this.send({ type: 'lockItem', slot }));
        btns.appendChild(b);
      }
      if (btns.children.length) row.appendChild(btns);
      eq.appendChild(row);
      if (item && this.enchantSlot === slot && item.rv === 5) eq.appendChild(this.flamePanel(world, slot, item)); // (14 Dec)
    }
    if (p.keepsake) {
      // (0.53) the keepsake slot: Edric's Colours, always your level, kept through rebirth
      const row = document.createElement('div');
      row.className = 'eq-row keepsake';
      const cell = itemCell(this.tooltip, p.keepsake);
      const text = document.createElement('div');
      text.innerHTML = `<div class="eq-slot">Keepsake · always your level</div><div class="eq-name immortal" style="color:${RARITIES[p.keepsake.rarity].color}">${itemName(p.keepsake)}</div>`;
      row.append(cell, text);
      eq.appendChild(row);
    }
    eq.insertAdjacentHTML('beforeend', chaseHtml(p)); // (2.6.8) what to chase
    this.renderEternal(world); // (0.71)
    // Combat Power, worked out once per render; item tooltips compare against it.
    const now = steadyRatings(world);
    outworkedProbe = (item) => world.player === p && !!world.outworked && world.outworked(item);
    powerProbe = { now, with: (item) => (world.player === p ? ratingsWith(world, item) : null), empty: (item) => !p.equipped[item.slot] };
    $('power-card').innerHTML = `<div class="cp"><small>Combat Power</small>${now.cp.toLocaleString()}</div><div class="sub"><span>${statIcon('ad')}Might <b>${now.might.toLocaleString()}</b></span><span>${statIcon('armor')}Resolve <b>${now.resolve.toLocaleString()}</b></span>${p.level >= 90 ? `<span class="cp-star" title="Starlight: every upgrade on what you wear, added up. The Starlit maps of the Far Lands ask for it."><b class="st-light">★ ${starlightOf(p)}</b> Starlight</span>` : ''}</div>`;
    const chase = eq.querySelector('.gear-chase');
    if (chase) chase.addEventListener('toggle', () => { try { localStorage.setItem('afterwish-chase', chase.open ? '1' : '0'); } catch { /* private mode */ } });

    const s = p.stats, num = (n) => Math.round(n || 0).toLocaleString('en-US');
    const reduction = Math.round((1 - 100 / (100 + s.armor)) * 100);
    const rows = [
      ['Level', p.level],
      ['Health', num(s.maxHp)],
      ['Mana', num(s.maxMp)], // (1.100)
      [world.cls === 'mage' || world.cls === 'mender' ? 'Magic Attack' : 'Attack', num(s.ad)],
      ['Armor', `${num(s.armor)} <span class="st-sub">(${reduction}% less damage)</span>`],
      ['Attack Speed', s.as.toFixed(2) + ' / s'],
      ['Move Speed', s.ms.toFixed(1) + (s.msRaw > s.ms + 0.05 ? `<span class="x-detail"> (${s.msRaw.toFixed(1)} on paper: speed past +25% counts for less, and never past +45%)</span>` : '')],
      ['Cooldown Reset', `${Math.round((s.cdReset || 0) * 10) / 10}%<span class="x-detail"> (a skill's chance to have no cooldown; never the biggest ones)</span>`],
      ['Crit Chance', Math.min(100, Math.round(s.crit)) + '%' + (s.critRaw > s.crit ? `<span class="x-detail"> (${Math.round(s.critRaw)}% on paper: past ${CONFIG.CRIT_SOFT.full}%, each point counts half)</span>` : '')],
      ['Crit Damage', Math.round(world.critMultiplier() * 100) + '%' + (s.crit > 100 ? `<span class="x-detail"> (+${Math.round((s.crit - 100) * CONFIG.CRIT_OVERFLOW * 100)}% from crit chance over 100%)</span>` : '')],
      ['Best wave', world.bestWave, true], // (1.12.8) the third: only in Detailed
    ];
    {
      // (1.9.15) Fellowship: from the account's other heroes
      const fel = world.trial ? 0 : fellowshipBonus(p.fellows, world.cls);
      if (fel > 0) rows.splice(1, 0, ['Fellowship', `+${Math.round(fel * 100)}% attack and health<span class="x-detail">, from your other heroes' levels</span>`]);
    }
    // (1.105.1) Ko Ko: "I would like the stats looks better, making it easier to look at each stat row." In groups, each
    // row its own band (the label left, the number right), so the eye can follow a row across
    const GROUP_OF = { Level: 'You', Ember: 'You', Fellowship: 'You', Health: 'Health and mana', Mana: 'Health and mana', Armor: 'Defense and movement', 'Move Speed': 'Defense and movement', 'Attack Speed': 'Offense', 'Cooldown Reset': 'Offense', 'Crit Chance': 'Offense', 'Crit Damage': 'Offense', 'Magic Attack': 'Offense', Attack: 'Offense' };
    const STAT_PIC = { Level: 'level', Ember: 'dmg', Fellowship: 'fel', Health: 'hp', Mana: 'mp', Armor: 'armor', 'Move Speed': 'ms', 'Attack Speed': 'as', 'Cooldown Reset': 'haste', 'Crit Chance': 'crit', 'Crit Damage': 'critd', 'Magic Attack': 'sp', Attack: 'ad' };
    const ORDER = ['You', 'Offense', 'Health and mana', 'Defense and movement', 'Other'];
    const byGroup = {};
    for (const r of rows) (byGroup[GROUP_OF[r[0]] || 'Other'] = byGroup[GROUP_OF[r[0]] || 'Other'] || []).push(r);
    $('stats').innerHTML = ORDER.filter((g) => byGroup[g]).map((g) => {
      const list = byGroup[g], allMore = list.every((r) => r[2]);
      return `<section class="st-group${allMore ? ' x-detail' : ''}"><h4>${g}</h4><dl>${list.map(([k, v, more]) => `<div class="st-row${more ? ' x-detail' : ''}"><dt>${statIcon(STAT_PIC[k])}${k}</dt><dd>${v}</dd></div>`).join('')}</dl></section>`;
    }).join('');

    const bag = $('bag');
    bag.innerHTML = '';
    let scrapTotal = 0, forAnvil = 0;
    const picks = anvilPicksOf(world, this.trade.offered ? this.trade.offered() : null);
    for (let i = 0; i < world.bagSize(); i++) {
      const item = p.bag[i] || null;
      const current = item ? p.equipped[item.slot] : null;
      const upgrade = item ? isUpgrade(world, item) : false; // (2.12.2) by real power
      const worked = item && !upgrade ? picks.get(item) || null : null; // (2.24.1) or once the Anvil has worked it: the best such piece for its slot
      if (worked) forAnvil++;
      if (item && !upgrade && !worked && !keep.has(item.rarity) && !item.locked) scrapTotal += scrapValue(item);
      const el = itemCell(this.tooltip, item, { button: !!item, compareTo: current, upgrade, worked });
      const offered = this.trade.offered ? this.trade.offered() : null;
      if (item && offered && offered.has(item.id)) el.classList.add('offered');
      if (item) {
        el.addEventListener('click', (ev) => {
          if (this.lockMode || ev.altKey) return this.send({ type: 'lockItem', index: i }); // (0.75.2)
          if (offered) return item.locked ? null : this.trade.toggle(item.id); // trading: a click puts it in (or takes it out of) your offer
          if ((ev.ctrlKey || ev.metaKey) && this.trade.party && this.trade.party()) return this.send({ type: 'dropItem', index: i });
          this.send({ type: ev.shiftKey ? 'discard' : 'equip', index: i });
        });
        el.addEventListener('contextmenu', (ev) => ev.preventDefault());
      }
      bag.appendChild(el);
    }
    // (1.99) the next two rows a Bag Expansion Token would open, crossed out, as in MapleStory's bag
    for (let i = 0, n = Math.min(BAG.per * 2, BAG_PLUS_MAX - (p.bagPlus || 0)); i < n; i++) {
      const el = document.createElement('span');
      el.className = 'cell locked';
      el.setAttribute('aria-label', 'A locked slot');
      bag.appendChild(el);
    }
    this.bagMore(world, 'gear');
    $('bag-count').textContent = `${p.bag.length} / ${world.bagSize()}`;
    this.renderUse(world); // (1.94) the Use tab
    this.renderEtc(world); // (2.56.0) the Etc tab: what was the pouch
    const offeredIds = this.trade.offered ? this.trade.offered() : null;
    const ups = Object.keys(bestUpgrades(p.equipped, p.bag, world.cls, offeredIds || new Set(), p.spec, (it) => gearGainOf(world, it))).length; // (2.12.2) as "Wear upgrades" decides
    const eqAll = $('btn-equip-all');
    eqAll.innerHTML = ups ? `<i>▲</i> Wear upgrades <b>${ups}</b>` : forAnvil ? `<b class="amber">▲ ${forAnvil}</b> better once worked` : 'No upgrades';
    eqAll.classList.toggle('primary', !!ups); eqAll.classList.toggle('ghost', !ups);
    eqAll.title = forAnvil ? 'A piece with an amber arrow is of a higher level than the one you wear and would be the better one once worked at the Anvil. Click it to wear it, then work it.' : '';
    eqAll.disabled = !ups || !!world.trial;
    const asel = $('auto-scrap'); // (0.75.3)
    if (asel) {
      asel.value = p.autoScrapAt == null ? '' : p.autoScrapCustom ? 'custom' : String(p.autoScrapAt);
      asel.disabled = !!world.trial;
      asel.style.color = p.autoScrapAt == null || p.autoScrapCustom ? '' : RARITIES[p.autoScrapAt].color;
      // (1.3.2) the hero carries Never scrap with it (auto-scrap runs in the game, and on the server): kept in step
      // (1.4.5) sent once per change: on a server the hero's copy only changes when the server says so, and sending
      // from here (send redraws this) went round and round until the page fell over
      const want = [...this.keep.get()].sort().join(), has = [...(p.autoScrapKeep || [])].sort().join();
      if (want !== has && want !== this.keepSent && !world.trial) {
        this.keepSent = want;
        this.send({ type: 'autoScrapKeep', keep: this.keep.get() });
      }
    }
    const lk = $('btn-lock-mode'); // (0.75.2)
    if (lk) {
      lk.classList.toggle('on', !!this.lockMode);
      lk.innerHTML = `${LOCK_SVG}${this.lockMode ? 'Done' : `Lock${p.bag.some((it) => it && it.locked) ? ` <b>${p.bag.filter((it) => it && it.locked).length}</b>` : ''}`}`;
      lk.disabled = !!world.trial;
    }
    $('bag').classList.toggle('lock-mode', !!this.lockMode);
    const btn = $('btn-scrap');
    btn.innerHTML = scrapTotal ? `${goodImg('scrap', 'small')}Scrap the rest <b>+${shortNum(scrapTotal)}</b>` : 'Nothing to scrap';
    btn.title = `Breaks down everything that is not an upgrade${keep.size ? `. Keeps ${[...keep].sort().map((i) => RARITIES[i].name).join(', ')} pieces however they compare` : ''}`;
    btn.disabled = !scrapTotal;
  }

  /**
   * (0.71) The Eternal panel: one row a slot, what this class has (worn or not), its level, and Feeding.
   * Hidden until the first piece or Essence.
   */
  renderEternal(world) {
    const p = world.player;
    const box = $('eternal-box');
    const owned = SLOTS.filter((s) => world.eternalAt && world.eternalAt(s));
    // (0.74) shown from level 100 (when Caelum is in reach), so it can be found before the first piece;
    // (0.74.1) in its own tab
    const frags = (p.misc && p.misc.eternalFragment) || 0; // (level 200) Eternal Fragments, from the weekly bosses
    const shown = !world.trial && (owned.length || frags > 0 || p.level >= 100);
    const heroesShown = !world.trial && !!p.keep; // (0.82) the Armory, once the keep is founded
    const loomShown = !world.trial && !!(p.loom && p.loom.open); // (1.10) the Loom, once Act II opens it
    if ((!shown && this.tab === 'eternal') || (!heroesShown && this.tab === 'heroes') || (!loomShown && this.tab === 'loom')) this.tab = 'gear';
    $('tab-loom').classList.toggle('hidden', !loomShown);
    $('tab-loom').classList.toggle('on', this.tab === 'loom');
    $('tab-loom').setAttribute('aria-selected', this.tab === 'loom' ? 'true' : 'false');
    $('tab-loom').classList.toggle('glow', loomShown && (p.stepLv || 0) < p.loom.cap && (p.skein || 0) >= stepCost((p.stepLv || 0) + 1));
    $('inv-loom-body').classList.toggle('hidden', this.tab !== 'loom');
    if (loomShown && this.tab === 'loom') renderLoom($('loom'), world, this.loomUi, this.send, this.tooltip);
    // (1.10) Cosmetics: every look, earned or not
    // (1.17) Potentials: once anything worn can carry one, or there is Wishglass to roll with
    const anyCube = CUBE_IDS.some((id) => cubeCount(p, id) > 0); // (14 Dec) any cube
    const potShown = this.potShown(world);
    if (!potShown && this.tab === 'potential') this.tab = 'gear';
    $('tab-pot').classList.toggle('hidden', !potShown);
    $('tab-pot').classList.toggle('on', this.tab === 'potential');
    $('tab-pot').setAttribute('aria-selected', this.tab === 'potential' ? 'true' : 'false');
    $('tab-pot').classList.toggle('glow', potShown && anyCube);
    $('inv-pot-body').classList.toggle('hidden', this.tab !== 'potential');
    if (potShown && this.tab === 'potential') renderPotentials($('potentials'), world, this.potUi, this.send, () => this.render(world));
    // (1.82) the Wishkin, once met: its stance, levels, choices and gear (ui/wishkin.js)
    const kinShown = !world.trial && !!p.wishkin && !!p.kin;
    if (!kinShown && this.tab === 'kin') this.tab = 'gear';
    $('tab-kin').classList.toggle('hidden', !kinShown);
    $('tab-kin').classList.toggle('on', this.tab === 'kin');
    $('tab-kin').setAttribute('aria-selected', this.tab === 'kin' ? 'true' : 'false');
    $('tab-kin').classList.toggle('glow', kinShown && (p.kin.bag.length > 0 || [5, 10, 15, 20].some((t) => p.kin.lv >= t && ['heal', 'attack', 'guard'].some((s) => p.kin.picks[s][t] == null))));
    $('inv-kin-body').classList.toggle('hidden', this.tab !== 'kin');
    if (kinShown && this.tab === 'kin') renderWishkin($('wishkin'), world, { redraw: () => this.world && this.render(this.world) }, this.send);
    // (gear rework, stage 8) the Forge: crafting from Ore, the Boss Coin shop, the account's storage (ui/forge.js)
    if (world.trial && this.tab === 'forge') this.tab = 'gear';
    $('tab-forge').classList.toggle('hidden', !!world.trial || world.mode !== 'explore');
    $('tab-forge').classList.toggle('on', this.tab === 'forge');
    $('tab-forge').setAttribute('aria-selected', this.tab === 'forge' ? 'true' : 'false');
    $('inv-forge-body').classList.toggle('hidden', this.tab !== 'forge');
    if (this.tab === 'forge') renderForge($('forge'), world, this.send, (it) => itemCell(this.tooltip, it), this.keeper);
    if (world.trial && this.tab === 'cosmetics') this.tab = 'gear';
    $('tab-cos').classList.toggle('hidden', !!world.trial);
    $('tab-cos').classList.toggle('on', this.tab === 'cosmetics');
    $('tab-cos').setAttribute('aria-selected', this.tab === 'cosmetics' ? 'true' : 'false');
    $('inv-cos-body').classList.toggle('hidden', this.tab !== 'cosmetics');
    if (this.tab === 'cosmetics') this.cosNew = renderCosmetics($('cosmetics'), world, this.cosUi, this.send, this.tooltip); // (1.21) how many are new
    if (this.onTab) this.onTab(this.tab);
    $('tab-heroes').classList.toggle('hidden', !heroesShown);
    $('inv-heroes-body').classList.toggle('hidden', this.tab !== 'heroes');
    $('tab-heroes').classList.toggle('on', this.tab === 'heroes');
    $('tab-heroes').setAttribute('aria-selected', this.tab === 'heroes' ? 'true' : 'false');
    if (heroesShown && this.tab === 'heroes') renderArmory($('armory'), world, this.armoryUi, this.send, this.tooltip, () => this.render(world));
    $('tab-eternal').classList.toggle('hidden', !shown);
    $('tab-eternal').classList.toggle('glow', shown && frags >= ETERNAL.forgeFrags && owned.length < 5);
    for (const [id, tab] of [['tab-gear', 'gear'], ['tab-eternal', 'eternal']]) {
      $(id).classList.toggle('on', this.tab === tab);
      $(id).setAttribute('aria-selected', this.tab === tab ? 'true' : 'false');
    }
    $('inv-gear-body').classList.toggle('hidden', this.tab !== 'gear');
    $('inv-eternal-body').classList.toggle('hidden', this.tab !== 'eternal');
    this.settleTabStrip(); // (1.12.7)
    if (!shown) return;
    $('eternal-ess').innerHTML = `${owned.length} of 5 &middot; <b>${frags.toLocaleString()}</b> Eternal Fragment${frags === 1 ? '' : 's'} &middot; from the weekly bosses in the Boss Hall`;
    const root = $('eternal');
    root.innerHTML = '';
    const immortals = p.bag.map((it, i) => [it, i]).filter(([it]) => it && it.rarity === 6);
    { // (gear rework, stage 7) the Eternal weapon's waking (sim/liberate.js): where it stands, and the forge's part
      const L = p.lib || { step: 0, n: 0 }, wake = document.createElement('div');
      wake.className = 'et-wake setting-desc';
      const steps = [`Raise your Eternal weapon to level ${LIB.level} and wear it`, `Beat ${LIB.bosses} bosses of level ${LIB.bossLevel} or more with it in hand (${Math.min(L.n, LIB.bosses)} of ${LIB.bosses})`, `Give it ${LIB.fragments} Eternal Fragments, here`];
      wake.innerHTML = L.step >= 3 ? `<b>Your Eternal weapon is awake.</b> ${esc(LIB_SKILLS[world.cls] ? LIB_SKILLS[world.cls].name : '')} is on 4 while you wear an Eternal weapon.`
        : `<b>The Eternal weapon's waking</b><ol>${steps.map((t, i) => `<li class="${i < L.step ? 'done' : i === L.step ? 'now' : ''}">${t}</li>`).join('')}</ol>`;
      if (L.step === 2) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'primary tiny';
        b.textContent = `Wake it · ${LIB.fragments} Eternal Fragments`;
        b.disabled = frags < LIB.fragments;
        b.addEventListener('click', () => this.send({ type: 'libFree' }));
        wake.appendChild(b);
      }
      root.appendChild(wake);
    }
    // (2.51.3) the Eternal trail's box is with the other cosmetics now (the Cosmetics tab), as Ko Ko asked
    for (const slot of SLOTS) {
      const it = world.eternalAt(slot);
      const row = document.createElement('div');
      row.className = 'eq-row et-row';
      const cell = itemCell(this.tooltip, it);
      if (!it) {
        cell.innerHTML = gearIcon(slot);
        cell.style.opacity = 0.25;
      }
      const text = document.createElement('div');
      const worn = it && p.equipped[slot] === it;
      const lv = it ? it.level || 1 : 0;
      const need = it && lv < ETERNAL.maxLevel ? ETERNAL.xpFor(lv) : 0;
      text.innerHTML = it
        ? `<div class="eq-slot">${SLOT_NAMES[slot]} &middot; level ${lv}/${ETERNAL.maxLevel} &middot; ${slotsOpen(it)} passive${slotsOpen(it) > 1 ? 's' : ''}${worn ? ' &middot; worn' : ''}</div><div class="eq-name eternal">${itemName(it)}</div><div class="et-xp"><i style="width:${need ? Math.round(((it.xp || 0) / need) * 100) : 100}%"></i></div><div class="et-passives">${(it.passives || []).map((ps) => `<div><b>${ETERNAL_PASSIVES[ps.key] ? ETERNAL_PASSIVES[ps.key].name : ps.key}</b> ${passiveText(ps, it, true)}</div>`).join('')}${nextSlotAt(it) ? `<div class="et-locked">Another passive at level ${nextSlotAt(it)}.</div>` : ''}</div>`
        : `<div class="eq-slot">${SLOT_NAMES[slot]}</div><div class="eq-name" style="color:var(--muted)">Crake, in Haven, trades it for ${ETERNAL.forgeFrags} Eternal Fragments</div>`;
      row.append(cell, text);
      const btns = document.createElement('div');
      btns.className = 'eq-btns';
      const add = (label, title, cmd, off = false) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'ghost tiny ench-btn';
        b.textContent = label;
        b.title = title;
        b.disabled = off;
        b.addEventListener('click', () => (typeof cmd === 'function' ? cmd() : this.send(cmd)));
        btns.appendChild(b);
      };
      if (it) {
        if (worn) add('Take off', 'Back here; the slot is left empty', { type: 'stowEternal', slot });
        else { // (2.51.3) Ko Ko: "the eternal gear wear button does not seem to work": below its level the press was refused, and the word on it stood behind this window
          const from = it.rv === 5 ? it.tier || 0 : 0, low = from > p.level;
          add(low ? `From level ${from}` : 'Wear', low ? `You are level ${p.level}: it can be worn from level ${from}` : 'Put it on; what you wear there goes to the gear box', { type: 'wearEternal', slot }, low);
        }
        // (level 200) a level for Eternal Fragments and gold
        const lvNow = it.level || 1, full = lvNow >= ETERNAL.maxLevel, c = ETERNAL.levelCost(lvNow);
        add(full ? 'Top level' : `Level up · ${c.frags}`, full ? 'At its last level' : `Level ${lvNow + 1}: ${c.frags} Eternal Fragments and ${c.gold.toLocaleString()} gold (you have ${frags} and ${(p.gold || 0).toLocaleString()})`, { type: 'levelEternal', slot }, full || frags < c.frags || (p.gold || 0) < c.gold);
      }
      row.appendChild(btns);
      root.appendChild(row);
      if (it && this.feedSlot === slot) {
        const fp = document.createElement('div');
        fp.className = 'ench-panel et-feed';
        const room = xpToMax(it);
        fp.innerHTML = `<div class="setting-desc">An Immortal gives ${ETERNAL.immortalXp} (+${ETERNAL.starXp} a star); one Essence ${ETERNAL.essenceXp}. ${Math.round(room)} more to its last level; anything past that comes back as Essence.</div>`;
        // (0.75) choose the Immortals first (click to pick, again to put back), then feed them with one button
        // that asks once more; nothing is eaten from a single click any more
        if (!this.feedPick || this.feedPick.slot !== slot) this.feedPick = { slot, ids: new Set(), armed: false };
        const pick = this.feedPick;
        for (const id of [...pick.ids]) if (!immortals.some(([f]) => String(f.id) === id)) pick.ids.delete(id);
        const list = document.createElement('div');
        list.className = 'et-food';
        for (const [food] of immortals) {
          const id = String(food.id);
          const c = itemCell(this.tooltip, food, { button: true });
          if (food.locked) {
            // (0.75.2) locked: shown, never chosen
            c.disabled = true;
            c.title = 'Locked: unlock it in the gear box (Alt+click) to feed it';
            list.appendChild(c);
            continue;
          }
          c.classList.toggle('picked', pick.ids.has(id));
          c.title = `${pick.ids.has(id) ? 'Chosen' : 'Choose it'} (+${feedValue(food)})`;
          c.addEventListener('click', () => {
            if (pick.ids.has(id)) pick.ids.delete(id);
            else pick.ids.add(id);
            pick.armed = false;
            this.render(world);
          });
          list.appendChild(c);
        }
        if (!immortals.length) list.innerHTML = '<span class="setting-desc">No Immortals in your gear box.</span>';
        fp.appendChild(list);
        if (immortals.length) {
          const bar = document.createElement('div');
          bar.className = 'et-feed-bar';
          const all = document.createElement('button');
          all.type = 'button';
          all.className = 'ghost tiny';
          const free = immortals.filter(([f]) => !f.locked);
          const every = free.length > 0 && pick.ids.size === free.length;
          all.textContent = every ? 'Choose none' : 'Choose all';
          all.addEventListener('click', () => {
            pick.ids = every ? new Set() : new Set(free.map(([f]) => String(f.id)));
            pick.armed = false;
            this.render(world);
          });
          let xp = 0;
          for (const [f] of immortals) if (pick.ids.has(String(f.id))) xp += feedValue(f);
          const copy = { level: it.level || 1, xp: it.xp || 0, passives: (it.passives || []).slice() };
          feedPreview(copy, Math.min(xp, room), () => 0);
          const go = document.createElement('button');
          go.type = 'button';
          go.className = pick.armed ? 'primary tiny danger' : 'primary tiny';
          go.disabled = !pick.ids.size;
          go.textContent = !pick.ids.size ? 'Choose Immortals to feed' : pick.armed ? `Click again: feed ${pick.ids.size} Immortal${pick.ids.size > 1 ? 's' : ''} (they are gone for good)` : `Feed ${pick.ids.size} chosen · +${xp.toLocaleString()} exp · level ${it.level || 1} → ${copy.level}${xp > room ? ' (the rest stay in your box)' : ''}`;
          go.addEventListener('click', () => {
            if (!pick.armed) {
              pick.armed = true;
              return this.render(world);
            }
            this.send({ type: 'feedEternal', slot, ids: [...pick.ids] });
            this.feedPick = null;
          });
          bar.append(all, go);
          fp.appendChild(bar);
        }
        const eb = document.createElement('button');
        eb.type = 'button';
        eb.className = 'primary tiny';
        const can = Math.min(p.eternalEssence || 0, room / ETERNAL.essenceXp);
        eb.textContent = can > 0 ? `Feed ${can.toFixed(1)} Essence` : 'No Essence';
        eb.disabled = !(can > 0);
        eb.addEventListener('click', () => this.send({ type: 'feedEternal', slot }));
        fp.appendChild(eb);
        root.appendChild(fp);
      }
    }
  }

  /**
   * (1.12.7) The tab strip: arrows (and a wheel) scroll it sideways when the tabs don't all fit, the open tab is kept
   * in view, and All lists every system you have, in a grid, to jump straight to one. More systems arrive as you go:
   * add a button to the strip in index.html (with data-icon and data-desc) and it shows up in both.
   */
  wireTabStrip() {
    const strip = document.querySelector('#inventory .inv-tabs');
    const bar = strip.parentElement;
    const pop = $('inv-all-pop'), all = $('inv-all');
    const edges = () => {
      const over = strip.scrollWidth > strip.clientWidth + 2;
      bar.classList.toggle('over', over);
      bar.classList.toggle('at-start', strip.scrollLeft <= 2);
      bar.classList.toggle('at-end', strip.scrollLeft + strip.clientWidth >= strip.scrollWidth - 2);
    };
    this.tabEdges = edges;
    for (const b of bar.querySelectorAll('.inv-scroll')) {
      b.addEventListener('click', () => strip.scrollBy({ left: (b.classList.contains('left') ? -1 : 1) * strip.clientWidth * 0.7, behavior: 'smooth' }));
    }
    strip.addEventListener('scroll', edges, { passive: true });
    strip.addEventListener('wheel', (e) => {
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX) || strip.scrollWidth <= strip.clientWidth) return;
      strip.scrollLeft += e.deltaY;
      e.preventDefault();
    }, { passive: false });
    window.addEventListener('resize', edges);
    const close = () => {
      pop.classList.add('hidden');
      all.setAttribute('aria-expanded', 'false');
    };
    all.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!pop.classList.contains('hidden')) return close();
      const tabs = [...strip.querySelectorAll('.inv-tab')].filter((t) => !t.classList.contains('hidden'));
      pop.innerHTML = tabs.map((t) => `<button type="button" role="menuitem" class="inv-all-item ${[...t.classList].filter((c) => /-tab$/.test(c) && c !== 'inv-tab').join(' ')}${t.classList.contains('on') ? ' on' : ''}${t.classList.contains('glow') ? ' glow' : ''}" data-for="${t.id}"><i aria-hidden="true">${t.dataset.icon || ''}</i><b>${t.textContent.replace(t.dataset.icon || '', '').trim()}</b><span>${t.dataset.desc || ''}</span></button>`).join('');
      pop.classList.remove('hidden');
      all.setAttribute('aria-expanded', 'true');
    });
    pop.addEventListener('click', (e) => {
      const it = e.target.closest('.inv-all-item');
      if (!it) return;
      close();
      $(it.dataset.for).click();
    });
    document.addEventListener('click', (e) => { if (!pop.contains(e.target) && e.target !== all) close(); });
    this.closeAllPop = close;
  }

  /** (1.12.7) After the tabs are drawn: the open one scrolled into view, and the strip's arrows only where needed. */
  settleTabStrip() {
    const strip = document.querySelector('#inventory .inv-tabs');
    if (!strip || !this.tabEdges) return;
    const on = strip.querySelector('.inv-tab.on');
    if (on && this.tabShownFor !== this.tab) {
      this.tabShownFor = this.tab;
      const l = on.offsetLeft - strip.offsetLeft, r = l + on.offsetWidth;
      if (l < strip.scrollLeft) strip.scrollLeft = l - 24;
      else if (r > strip.scrollLeft + strip.clientWidth) strip.scrollLeft = r - strip.clientWidth + 24;
    }
    this.tabEdges();
  }

  /** The Potential tab: once anything worn can carry one, or there is any Cube to roll with. */
  potShown(world) {
    const p = world.player;
    return !world.trial && (SLOTS.some((sl) => canPotential(p.equipped[sl])) || CUBE_IDS.some((id) => cubeCount(p, id) > 0));
  }

  /** (0.62.1) The wallet in the gear window's head: big numbers with icons, and what each is for on hover. */
  wallet(world) {
    const p = world.player;
    const box = $('inv-res');
    const have = { gold: p.gold || 0, tickets: p.tickets || 0, scrap: p.scrap || 0, dust: p.dust || 0, keys: p.keys || 0, essence: (p.rebirth && p.rebirth.essence) || 0 };
    box.innerHTML = '';
    box.className = 'drawer-note wallet';
    for (const w of WALLET) {
      if (w.rebirth) continue; // (2.57.1) Echo Essence: rebirth is gone and nothing takes it any more (a veteran's is still in the save). Ko Ko: "we don't need the echo recall system as rebirth is gone"
      const el = document.createElement('span');
      el.className = 'wallet-chip';
      el.style.setProperty('--c', w.color);
      el.innerHTML = `${goodImg(w.key) || `<svg viewBox="0 0 24 24" aria-hidden="true">${w.icon}</svg>`}<b>${shortNum(have[w.key])}</b><span class="wallet-name">${w.name}</span>`; // (1.12.7) 2.29B; the whole number on hover
      el.setAttribute('aria-label', `${w.name}: ${have[w.key]}`);
      el.addEventListener('mouseenter', () => this.tooltip.show(walletTooltip(w, have[w.key]), el, w.color));
      el.addEventListener('mouseleave', () => this.tooltip.hide());
      box.appendChild(el);
    }
  }

  /**
   * (14 Dec) Flames, as MapleStory's bonus stats: each line with its "+" in its tier's colour, and a roll of them all with
   * Recasting Sand (gear of 150 and below) or Starfire (any, and better).
   */
  flamePanel(world, slot, item) {
    const p = world.player;
    const box = document.createElement('div');
    box.className = 'ench-panel fl-panel';
    const lines = (item.flames || []).map((f) => `<div class="fl-line"><span>${esc(flameText(f, item.tier))}</span><b style="color:${FLAME_COLORS[f.t] || '#fff'}">tier ${f.t}</b></div>`).join('') || '<div class="fl-line dim">No flames on this piece.</div>';
    const sand = (p.misc && p.misc.sand) || 0, fire = (p.misc && p.misc.starfire) || 0;
    const btn = (how, have, need, label) => {
      const why = flameBlock(item, how) || (have < need ? `Needs ${need} (you have ${have})` : '');
      return `<button type="button" class="ghost tiny fl-roll" data-how="${how}" ${why ? `disabled title="${esc(why)}"` : ''}>${label} · ${need} <small>(${have})</small></button>`;
    };
    box.innerHTML = `<p class="setting-desc">Flames are this piece's bonus stats, on top of its own (shown as a coloured +). A roll changes them all at once: Recasting Sand on gear of level ${SAND_MAX_TIER} and below; Starfire on any, with better tiers.</p>
      <div class="fl-lines">${lines}</div>
      <div class="fl-btns">${btn('sand', sand, flameCost(item, 'sand').sand, 'Recasting Sand')}${btn('starfire', fire, 1, 'Starfire')}</div>`;
    for (const b of box.querySelectorAll('.fl-roll')) b.addEventListener('click', () => { this.send({ type: 'flame', slot, how: b.dataset.how }); setTimeout(() => this.render(world), 60); });
    return box;
  }

  /**
   * Rerolling (0.43): every line of one equipped item, with how good its roll is and a Reroll button
   * (gold and scrap, the same price every time). Reforging: turn one bonus line into a stat you choose.
   */
  enchantPanel(world, slot, item) {
    const p = world.player;
    const box = document.createElement('div');
    box.className = 'ench-panel';
    const rc = rerollCost(item);
    const sand = sandCost(item), haveSand = (p.misc && p.misc.sand) || 0; // (1.90) Recasting Sand
    const canRoll = p.gold >= rc.gold && p.scrap >= rc.scrap && haveSand >= sand;
    const fc = enchantCost(item);
    const canForge = p.gold >= fc.gold && (p.dust || 0) >= fc.dust;
    const open = enchantable(item);
    const choices = reforgeChoices(item);
    box.innerHTML = `<p class="setting-desc"><b>Reroll</b> a line for a fresh number of the same stat, as often as your Sand allows: <b>${rc.gold.toLocaleString()} gold + ${rc.scrap.toLocaleString()} scrap + ${sand} Recasting Sand</b> a time (you have <b${haveSand < sand ? ' style="color:#ff8a8a"' : ''}>${haveSand}</b> Sand; it comes from elites, Storied enemies, bosses, danger maps and sealed Breaches). The mark beside each line shows how good its roll is, in the rarity colours, from Common up to Immortal for the very best. ${this.reforgeKey || item.eternal ? '' : `<b>Reforge</b> turns a bonus line into a stat you choose: ${fc.gold.toLocaleString()} gold + ${fc.dust} Wishdust; once reforged, only that line can be reforged again, and each time costs more.`}</p>`;
    // (0.62) the pity count, and a guard against rerolling an Immortal-tier line by accident
    const guard = guardImmortal();
    const left = REROLL_PITY - (item.pity || 0);
    const pity = document.createElement('div');
    pity.className = 'ench-pity';
    const topName = item.eternal ? 'Eternal' : 'Immortal'; // (0.75.3)
    pity.innerHTML = `<span>${topName}-tier line guaranteed within <b>${String(left).padStart(2, '\u2007')}</b> rerolls on this item</span><label><input type="checkbox"${guard ? ' checked' : ''}> Lock ${topName}-tier lines (no rerolling them)</label>`;
    pity.querySelector('input').addEventListener('change', (e) => {
      setGuardImmortal(e.target.checked);
      this.armed = null;
      this.render(world);
    });
    box.appendChild(pity);
    const stats = itemStats(item);
    Object.keys(item.stats).forEach((k) => {
      const row = document.createElement('div');
      row.className = 'ench-row';
      const isImm = lineTier(item, k) >= topTier(item); // (0.75.3) on Eternal gear the lock is for Eternal-tier lines
      // (0.65) A guarded Immortal-tier line is locked outright: its buttons go grey the moment it lands,
      // so spam-clicking Reroll can never take it away (the old 'Sure?' could be clicked through).
      const locked = guard && isImm;
      const reroll = (msg) => {
        if (!locked) this.send(msg);
      };
      const q = rollQuality(item, k);
      const t = RARITIES[lineTier(item, k)];
      const { lo, hi } = statRange(item, k);
      row.innerHTML = `<span class="ench-stat">${rollPip(item, k)}${formatStat(k, stats[k])}${item.enchantKey === k ? ' ✦' : ''}${isMainStat(item, k) ? ' <small>(main)</small>' : ''}</span><span class="ench-q" style="color:${t.color}" title="Rolls between ${lo} and ${hi} before upgrades">${t.name} · ${item.stats[k]} of ${lo}–${hi}</span>`;
      const btns = document.createElement('span');
      btns.className = 'ench-btns';
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'ghost tiny';
      b.textContent = locked ? 'Locked' : 'Reroll';
      b.disabled = locked || !canRoll || q >= 1;
      b.title = q >= 1 ? 'Already the best roll this line can have' : locked ? `${topName === 'Eternal' ? 'An Eternal' : 'An Immortal'}-tier line: untick the lock above to reroll it` : `A fresh roll between ${lo} and ${hi}`;
      b.addEventListener('click', () => reroll({ type: 'enchant', slot, key: k }));
      btns.appendChild(b);
      if (p.rebirth && p.rebirth.n) {
        // (0.62.1) always there once reborn (greyed out when short), so the buttons never shift
        // Echoes (0.53): the same reroll for Echo Essence
        const eb = document.createElement('button');
        eb.type = 'button';
        eb.className = 'ghost tiny echo-btn';
        eb.textContent = `${ECHOES.reroll} Ess.`;
        eb.title = `Reroll for ${ECHOES.reroll} Echo Essence instead of gold and scrap`;
        eb.disabled = locked || p.rebirth.essence < ECHOES.reroll || q >= 1;
        eb.addEventListener('click', () => reroll({ type: 'enchant', slot, key: k, essence: true }));
        btns.appendChild(eb);
      }
      if (!isMainStat(item, k) && open.includes(k) && choices.length) {
        const f = document.createElement('button');
        f.type = 'button';
        f.className = 'ghost tiny forge';
        f.textContent = this.reforgeKey === k ? 'Cancel' : 'Reforge';
        f.title = 'Turn this line into a stat you choose, for Wishdust';
        f.addEventListener('click', () => {
          this.reforgeKey = this.reforgeKey === k ? null : k;
          this.render(world);
        });
        btns.appendChild(f);
      }
      row.appendChild(btns);
      box.appendChild(row);
      if (this.reforgeKey === k && open.includes(k)) {
        const pick = document.createElement('div');
        pick.className = 'ench-pick';
        pick.innerHTML = `<span>Make ${STATS[k].label} into (${fc.gold.toLocaleString()} gold + ${fc.dust} Wishdust):</span>`;
        for (const to of choices) {
          const c = document.createElement('button');
          c.type = 'button';
          c.className = 'ghost tiny';
          c.textContent = STATS[to].label;
          c.disabled = !canForge;
          c.addEventListener('click', () => {
            this.reforgeKey = null;
            this.send({ type: 'reforge', slot, key: k, to });
          });
          pick.appendChild(c);
        }
        box.appendChild(pick);
      }
    });
    box.appendChild(this.autoRollBox(world, slot, item));
    return box;
  }

  /**
   * (0.81.6) The auto-roller: choose the tier each line should reach, and it rerolls them for you until
   * they do (or the limit, or your gold and scrap, runs out). Open once a class has beaten the Quiet.
   */
  autoRollBox(world, slot, item) {
    const p = world.player;
    const wrap = document.createElement('div');
    wrap.className = 'auto-roll';
    if (!(world.autoRollOpen && world.autoRollOpen())) {
      wrap.innerHTML = `<p class="setting-desc locked-note"><b>Auto-roll</b> opens once any class on your account has beaten the Quiet (mastered).</p>`;
      return wrap;
    }
    const all = loadAutoRoll();
    const cfg = all[slot] || (all[slot] = { targets: {}, max: 50, essence: false });
    const save = () => storeAutoRoll(all);
    const top = topTier(item);
    const tiers = [];
    for (let t = 3; t <= top; t++) tiers.push(t); // Epic and up: below that a single reroll does it
    const opt = (t, sel) => `<option value="${t}"${sel ? ' selected' : ''} style="color:${RARITIES[t].color}">${RARITIES[t].name}${t === top ? '' : ' or better'}</option>`;
    const head = document.createElement('div');
    head.className = 'auto-roll-head';
    head.innerHTML = `<b>Auto-roll</b><span class="setting-desc">Pick how good each line should be; it rerolls them until they all are. A line already there is never touched.</span>`;
    const setAll = document.createElement('select');
    setAll.innerHTML = `<option value="">Set every line…</option><option value="0">Off</option>${tiers.map((t) => opt(t, false)).join('')}`;
    setAll.addEventListener('change', () => {
      if (setAll.value === '') return;
      for (const k of Object.keys(item.stats)) cfg.targets[k] = Number(setAll.value);
      save();
      this.render(world);
    });
    head.appendChild(setAll);
    wrap.appendChild(head);
    const stats = itemStats(item);
    let need = 0;
    for (const k of Object.keys(item.stats)) {
      const row = document.createElement('label');
      row.className = 'auto-roll-row';
      const now = lineTier(item, k);
      const want = cfg.targets[k] || 0;
      const met = !want || now >= Math.min(top, want);
      if (!met) need++;
      row.innerHTML = `<span>${formatStat(k, stats[k])} <small style="color:${RARITIES[now].color}">${RARITIES[now].name}</small></span>`;
      const sel = document.createElement('select');
      sel.innerHTML = `<option value="0"${!want ? ' selected' : ''}>Off</option>${tiers.map((t) => opt(t, want === t)).join('')}`;
      sel.addEventListener('change', () => {
        cfg.targets[k] = Number(sel.value);
        save();
        this.render(world);
      });
      row.appendChild(sel);
      const mark = document.createElement('i');
      mark.className = met ? 'ok' : 'todo';
      mark.textContent = !want ? '' : met ? '✓' : '…';
      row.appendChild(mark);
      wrap.appendChild(row);
    }
    const foot = document.createElement('div');
    foot.className = 'auto-roll-foot';
    const maxIn = document.createElement('input');
    maxIn.type = 'number';
    maxIn.min = '1';
    maxIn.max = '500';
    maxIn.value = String(cfg.max || 50);
    maxIn.title = 'The most rerolls one press may spend (up to 500)';
    maxIn.addEventListener('change', () => {
      cfg.max = Math.max(1, Math.min(500, Math.floor(Number(maxIn.value)) || 50));
      save();
      this.render(world);
    });
    const lim = document.createElement('label');
    lim.append('At most ', maxIn, ' rerolls');
    foot.appendChild(lim);
    const reborn = p.rebirth && p.rebirth.n;
    if (reborn) {
      const pay = document.createElement('select');
      pay.innerHTML = `<option value="g"${cfg.essence ? '' : ' selected'}>with gold and scrap</option><option value="e"${cfg.essence ? ' selected' : ''}>with Echo Essence (${ECHOES.reroll} each)</option>`;
      pay.addEventListener('change', () => {
        cfg.essence = pay.value === 'e';
        save();
        this.render(world);
      });
      foot.appendChild(pay);
    }
    const ess = !!(reborn && cfg.essence);
    const rc = rerollCost(item);
    const n = cfg.max || 50;
    const go = document.createElement('button');
    go.type = 'button';
    go.className = 'primary tiny';
    const afford = Math.min(Math.floor(((p.misc && p.misc.sand) || 0) / sandCost(item)), ess ? Math.floor((p.rebirth.essence || 0) / ECHOES.reroll) : Math.min(Math.floor(p.gold / rc.gold), Math.floor(p.scrap / rc.scrap))); // (1.90) and the Sand
    go.disabled = !need || afford < 1;
    go.textContent = !need ? (Object.values(cfg.targets).some((t) => t > 0) ? 'Every chosen line is there' : 'Choose a tier for a line first') : afford < 1 ? 'Not enough to reroll' : `Auto-roll ${need} line${need > 1 ? 's' : ''}`;
    go.title = ess ? `Up to ${Math.min(n, afford)} rerolls, ${ECHOES.reroll} Echo Essence each` : `Up to ${Math.min(n, afford)} rerolls, ${rc.gold.toLocaleString()} gold + ${rc.scrap.toLocaleString()} scrap each (at most ${(rc.gold * Math.min(n, afford)).toLocaleString()} gold + ${(rc.scrap * Math.min(n, afford)).toLocaleString()} scrap)`;
    go.addEventListener('click', () => this.send({ type: 'autoRoll', slot, targets: cfg.targets, max: cfg.max || 50, essence: ess }));
    foot.appendChild(go);
    const cost = document.createElement('span');
    cost.className = 'setting-desc';
    cost.textContent = ess ? `${ECHOES.reroll} Essence a reroll` : `${rc.gold.toLocaleString()} gold + ${rc.scrap.toLocaleString()} scrap a reroll`;
    foot.appendChild(cost);
    wrap.appendChild(foot);
    return wrap;
  }

  /** How many bag items are better than what is equipped (shown on the Gear button). */
  static upgradeCount(world) {
    if (world && world.player) setGearWearer(world.player); // (2.108.0) every level shown knows who it is for
    const p = world.player;
    // (2.6.9) only what can be worn now: not another class's weapon, nor a piece above the hero's level (the nudge and
    // the Inventory badge pointed at gear that would not go on)
    return p.bag.filter((it) => !(it.cls && it.cls !== world.cls) && !(it.rv === 5 && wearLevel(it) > p.level) && isUpgrade(world, it)).length; // (2.12.2) by real power
  }
}
