import { holdToRank } from '../input.js'; // (0.91.1)
import { slotKey } from './skillkeys.js'; // (1.33)
// The camp at the Echo Ring: where you spend what the echoes left behind.
//   The Ring     pick a checkpoint and wake it (one starglass shard)
//   Blacksmith   upgrade equipped gear with scrap and gold
//   Cache vault  loot caches, with their odds on display
//   Trainer      spend skill points on ability ranks, buy more with gold
// It is a menu screen for now. Every action is a command on the World, so the
// rules stay in sim/world.js and this file only draws buttons.
import { CONFIG } from '../config.js';
import { ABILITY_SLOTS } from '../sim/defs.js';
import { itemTypeName, SLOTS, SLOT_NAMES, RARITIES, CACHES, MAX_PLUS, itemName, itemScore, scrapValue, upgradeCost } from '../sim/items.js';
import { svg, abilityTooltip, gearIcon, rankPips } from './hud.js';
import { itemCell, isUpgrade } from './inventory.js';
import { RING_FOCUS, RING_FOCUS_IDS, ringCost } from '../sim/ring.js';
import { ringInfoHtml } from './ringinfo.js';

const $ = (id) => document.getElementById(id);

function costText(cost) {
  const parts = [];
  if (cost.scrap) parts.push(`${cost.scrap} scrap`);
  if (cost.gold) parts.push(`${cost.gold} gold`);
  if (cost.keys) parts.push(`${cost.keys} Warden key`);
  return parts.join(' + ');
}

export class Town {
  /**
   * @param {object} tooltip   shared Tooltip
   * @param {function} send    send(command) -> applies a command to the world
   * @param {function} onEnter onEnter(startWave) -> start a run
   */
  constructor(tooltip, send, onEnter, focus = null) {
    this.tooltip = tooltip;
    this.send = send;
    this.focus = focus; // (0.59) { get(), set(f) }: what the run's spoils are
    this.startWave = null;
    this.lastCache = null;
    $('btn-enter').addEventListener('click', () => onEnter(this.startWave));
    $('smith-scrap').addEventListener('click', () => this.send({ type: 'scrap' }));
    $('btn-tome').addEventListener('click', () => this.send({ type: 'buyTome' }));
  }

  /** Remember the item a cache just produced so render() can show it. */
  showCacheResult(item) {
    this.lastCache = item;
  }

  render(world) {
    const p = world.player;
    this.tooltip.hide();
    $('town-gold').textContent = p.gold.toLocaleString('en-US');
    $('town-scrap').textContent = p.scrap.toLocaleString('en-US');
    $('town-keys').textContent = p.keys;
    $('town-tickets').textContent = p.tickets;

    // --- Arena gate ------------------------------------------------------
    const max = world.maxCheckpoint;
    if (this.startWave == null || this.startWave > max) this.startWave = max;
    const gate = $('gate-waves');
    gate.innerHTML = '';
    for (let wv = 1; wv <= max; wv += CONFIG.BOSS_EVERY) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = `Wave ${wv}`;
      b.setAttribute('aria-pressed', wv === this.startWave ? 'true' : 'false');
      b.addEventListener('click', () => {
        this.startWave = wv;
        this.render(world);
      });
      gate.appendChild(b);
    }
    $('gate-best').textContent = world.bestWave ? `Best wave cleared: ${world.bestWave}. A new checkpoint opens after every boss.` : 'A new checkpoint opens after every boss.';
    if (this.focus) {
      // (0.59) what you are here for
      const f = this.focus.get();
      const fb = $('gate-focus');
      fb.innerHTML = '';
      for (const id of RING_FOCUS_IDS) {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = RING_FOCUS[id].name;
        b.setAttribute('aria-pressed', f.kind === id ? 'true' : 'false');
        b.addEventListener('click', () => {
          this.focus.set({ kind: id, slot: f.slot || 'weapon' });
          this.render(world);
        });
        fb.appendChild(b);
      }
      const sb = $('gate-slot');
      sb.classList.toggle('hidden', f.kind !== 'gear');
      sb.innerHTML = '';
      if (f.kind === 'gear') {
        for (const slot of SLOTS) {
          const b = document.createElement('button');
          b.type = 'button';
          b.textContent = SLOT_NAMES[slot];
          b.setAttribute('aria-pressed', (f.slot || 'weapon') === slot ? 'true' : 'false');
          b.addEventListener('click', () => {
            this.focus.set({ kind: 'gear', slot });
            this.render(world);
          });
          sb.appendChild(b);
        }
      }
      $('gate-focus-desc').textContent = `${RING_FOCUS[f.kind].desc} Every wave adds some, more the deeper you go, a boss three times as much. All of it comes home with you, a fall too.`;
      $('gate-info-body').innerHTML = ringInfoHtml(p.level, this.startWave, f); // (0.61.1) what the Ring pays
    }
    const shards = ringCost(this.startWave); // (0.61.1)
    $('btn-enter').textContent = p.tickets >= shards ? `Wake it at wave ${this.startWave} · ${shards} shards (you have ${p.tickets})` : `Not enough starglass shards (${shards} needed, you have ${p.tickets})`;
    $('btn-enter').disabled = p.tickets < shards;

    // --- Blacksmith ------------------------------------------------------
    const smith = $('smith-list');
    smith.innerHTML = '';
    const anvil = !world.anvilOpen || world.anvilOpen(); // (1.28) from level 100, once The Anvil is taken
    if (!anvil) smith.innerHTML = `<p class="setting-desc">Bram opens his anvil to you at level 100: take <b>The Anvil</b> from him in Haven. Until then, scrap what you don't need; the scrap keeps.</p>`;
    for (const slot of anvil ? SLOTS : []) {
      const item = p.equipped[slot];
      const row = document.createElement('div');
      row.className = 'town-row';
      const cell = itemCell(this.tooltip, item);
      if (!item) {
        cell.innerHTML = gearIcon(slot);
        cell.style.opacity = 0.35;
      }
      const text = document.createElement('div');
      text.className = 'town-row-text';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ghost';
      if (!item) {
        text.innerHTML = `<div class="eq-name" style="color:var(--muted)">No ${SLOT_NAMES[slot].toLowerCase()} equipped</div>`;
        btn.textContent = 'Upgrade';
        btn.disabled = true;
      } else {
        const maxed = (item.plus || 0) >= MAX_PLUS;
        const cost = upgradeCost(item);
        text.innerHTML = `<div class="eq-name" style="color:${RARITIES[item.rarity].color}">${itemName(item)}</div><div class="eq-slot">${maxed ? 'Fully upgraded' : costText(cost)}</div>`;
        btn.textContent = maxed ? 'Max' : (item.plus || 0) >= 10 ? `Temper to +${(item.plus || 0) + 1}` : `Upgrade to +${(item.plus || 0) + 1}`; // (1.90) past +10 a pass may fail: Bram's anvil says how
        btn.disabled = maxed || p.scrap < cost.scrap || p.gold < cost.gold;
        btn.addEventListener('click', () => this.send({ type: 'upgrade', slot }));
      }
      row.append(cell, text, btn);
      smith.appendChild(row);
    }
    let scrapTotal = 0;
    for (const it of p.bag) if (itemScore(it) <= itemScore(p.equipped[it.slot])) scrapTotal += scrapValue(it);
    const scrapBtn = $('smith-scrap');
    scrapBtn.textContent = scrapTotal ? `Scrap bag items that are not upgrades (+${scrapTotal} scrap)` : 'Nothing in your bag to scrap';
    scrapBtn.disabled = !scrapTotal;

    // --- Cache vault -----------------------------------------------------
    const list = $('cache-list');
    list.innerHTML = '';
    const bagFull = p.bag.length >= world.bagSize();
    for (const tier in CACHES) {
      const def = CACHES[tier];
      const total = def.odds.reduce((a, b) => a + b, 0);
      const odds = def.odds
        .map((o, i) => (o > 0 ? `<span style="color:${RARITIES[i].color}">${RARITIES[i].name} ${+((o / total) * 100).toFixed(1)}%</span>` : ''))
        .filter(Boolean)
        .join(' · ');
      const row = document.createElement('div');
      row.className = 'town-row cache';
      const text = document.createElement('div');
      text.className = 'cache-name';
      text.textContent = def.name;
      const oddsEl = document.createElement('div');
      oddsEl.className = 'odds';
      oddsEl.innerHTML = odds;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ghost';
      const cost = world.cacheCost(tier);
      btn.textContent = `Open · ${costText(cost)}`;
      btn.disabled = bagFull || p.gold < cost.gold || p.keys < cost.keys;
      btn.addEventListener('click', () => this.send({ type: 'openCache', tier }));
      row.append(text, btn, oddsEl);
      list.appendChild(row);
    }
    const result = $('cache-result');
    const item = this.lastCache && p.bag.includes(this.lastCache) ? this.lastCache : null;
    result.classList.toggle('hidden', !this.lastCache);
    result.innerHTML = '';
    if (this.lastCache) {
      const it = this.lastCache;
      const current = p.equipped[it.slot];
      const better = isUpgrade(world, it); // (2.12.2) by the hero's real power with it on
      const cell = itemCell(this.tooltip, it, { compareTo: current, upgrade: better });
      const text = document.createElement('div');
      text.className = 'town-row-text';
      text.innerHTML = `<div class="eq-slot">You found</div><div class="eq-name" style="color:${RARITIES[it.rarity].color}">${itemName(it)}</div><div class="eq-slot">${RARITIES[it.rarity].name} ${itemTypeName(it)} · power ${Math.round(itemScore(it))}${better ? ' · upgrade' : ''}</div>`;
      result.append(cell, text);
      if (item) {
        const eq = document.createElement('button');
        eq.type = 'button';
        eq.className = 'ghost';
        eq.textContent = 'Equip';
        eq.addEventListener('click', () => this.send({ type: 'equip', index: p.bag.indexOf(it) }));
        result.appendChild(eq);
      }
    }
    if (bagFull) {
      const warn = document.createElement('p');
      warn.className = 'setting-desc';
      warn.textContent = 'Your bag is full. Scrap something before opening a cache.';
      list.appendChild(warn);
    }

    // --- Trainer ---------------------------------------------------------
    $('trainer-points').textContent = `Skill points to spend: ${p.skillPoints} (${p.skillShards || 0} of ${CONFIG.SKILL_SHARDS} shards toward the next). Every level is a shard (Echo Ring bosses, first world-boss kills and some quests give more); five make a point. A skill has ${CONFIG.MAX_RANK} ranks. Each rank adds ${Math.round(CONFIG.RANK_DAMAGE * 100)}% damage (${Math.round(CONFIG.RANK_BUFF * 100)}% to the effect of a skill that deals none, like a roll or a blink that boosts you) and shortens the cooldown by ${Math.round(CONFIG.RANK_COOLDOWN * 100)}%.`;
    const tr = $('trainer-list');
    tr.innerHTML = '';
    for (const s of ABILITY_SLOTS) {
      const a = world.kit[s];
      const rank = p.ranks[s];
      const unlocked = world.abilityUnlocked(s);
      const row = document.createElement('div');
      row.className = 'town-row';
      const icon = document.createElement('div');
      icon.className = 'cell';
      icon.innerHTML = svg(a.icon || s);
      icon.addEventListener('mouseenter', () => this.tooltip.show(() => abilityTooltip(world, s), icon));
      icon.addEventListener('mouseleave', () => this.tooltip.hide());
      const text = document.createElement('div');
      text.className = 'town-row-text';
      const pips = rankPips(rank); // (1.8) and the Beyond ranks
      const bCap = CONFIG.MAX_RANK + CONFIG.BEYOND.ranks, beyondRow = 'qwer'.includes(s) && rank >= CONFIG.MAX_RANK;
      text.innerHTML = `<div class="eq-name">${a.name} <kbd>${slotKey(s) || a.key}</kbd></div><div class="pips static">${pips}</div>`;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ghost';
      btn.textContent = !unlocked ? `Level ${a.unlock}` : beyondRow ? (rank >= bCap ? 'Max' : (p.beyondPts || 0) > 0 ? 'Beyond' : 'Max') : rank >= CONFIG.MAX_RANK ? 'Max' : 'Rank up';
      btn.disabled = !unlocked || (beyondRow ? rank >= bCap || (p.beyondPts || 0) <= 0 : rank >= CONFIG.MAX_RANK || p.skillPoints <= 0);
      holdToRank(btn, (n) => this.send({ type: 'rankUp', slot: s, n })); // (0.91.1) hold to keep going; Shift-click for all
      btn.title = 'Hold to keep going · Shift-click for as many as you can';
      row.append(icon, text, btn);
      tr.appendChild(row);
    }
    const tome = $('btn-tome');
    const cost = world.tomeCost();
    const none = world.ranksLeft() <= 0;
    tome.textContent = none ? 'Every ability is covered' : `Buy a skill point · ${cost} gold`;
    tome.disabled = none || p.gold < cost;
  }
}
