// (1.82) The Wishkin tab (the Inventory): its level, its stance, a choice in each stance every five levels, and its
// collar, charm and bell (sim/kin.js).
import { KIN, kinXpTo, STANCES, STANCE_IDS, KIN_PICKS, KIN_TIERS, KIN_SLOTS, KIN_SLOT_NAMES, KIN_STATS, kinGear, kinNumbers, KIN_RARITIES } from '../sim/kin.js';
/** (1.84) A stance's icon, the same drawing as on the Wishkin and its chip. */
const stanceSvg = (s) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${STANCES[s].path}"/></svg>`;
import { bondOf, companionOf, WISHKIN } from '../sim/companions.js';

const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const pct = (v) => `${Math.round(v * 1000) / 10}%`;
const statLines = (it) => Object.entries(it.stats).map(([k, v]) => `<span>${esc(KIN_STATS[k].text(v))}</span>`).join('');
const col = (r) => (KIN_RARITIES[r] || KIN_RARITIES[0]).color;

/** Draw the tab into `root`; `send` sends a command. */
export function renderWishkin(root, world, ui, send) {
  const p = world.player, k = p.kin;
  if (!p.wishkin || !k) { root.innerHTML = '<p class="setting-desc">You haven\'t met your Wishkin yet.</p>'; return; }
  const name = bondOf(p).name || WISHKIN, out = !!companionOf(p);
  const N = kinNumbers(k, p.stats.maxHp), g = kinGear(k);
  const need = k.lv < KIN.maxLv ? kinXpTo(k.lv) : 0;
  const bar = need ? Math.min(100, (k.xp / need) * 100) : 100;
  const stanceBtns = [null, ...STANCE_IDS].map((s) => {
    const on = (k.stance || null) === s;
    return `<button type="button" class="kn-stance${on ? ' on' : ''}" data-kstance="${s || 'off'}"${s ? ` style="--kc:${STANCES[s].css}"` : ''}>${s ? `${stanceSvg(s)} ${STANCES[s].name}` : 'Resting'}</button>`;
  }).join('');
  const what = {
    heal: `Mends ${pct(N.healPct)} of the health of whoever near you is hurt most, every ${N.healEvery.toFixed(1)} s in a fight; ${pct(N.healPct * KIN.heal.lowMult)} at once when you fall below ${Math.round(KIN.heal.low * 100)}% (every ${Math.round(N.lowCd)} s).`,
    attack: `Strikes your target (or the nearest foe within ${KIN.attack.range} m of you) for ${Math.round(N.hitK * 100)}% of your attack damage, every ${N.hitEvery.toFixed(1)} s.`,
    guard: `Steps out in front of you, and the foes within ${KIN.guard.call} m of it turn on it: their blows land on its Ward (${Math.round(N.ward)}: ${Math.round(((KIN.guard.ward + KIN.guard.wardPerLv * k.lv) * (1 + g.ward / 100)) * 100)}% of your health), not on you. Bosses keep their eyes on you; it takes ${Math.round(N.share * 100)}% of each of their blows. A broken Ward is back in ${N.broken} s; it fills again out of a fight.`,
  };
  const picks = STANCE_IDS.map((s) => {
    const rows = KIN_TIERS.map((t) => {
      const open = k.lv >= t, cur = k.picks[s][t];
      return `<div class="kn-row${open ? '' : ' locked'}"><span class="kn-tier">${t}</span>${KIN_PICKS[s][t].map((o, i) => `<button type="button" class="kn-pick${cur === i ? ' on' : ''}" data-kpick="${s}:${t}:${i}"${open ? '' : ' disabled'}><b>${esc(o.name)}</b><small>${esc(o.text)}</small></button>`).join('')}</div>`;
    }).join('');
    return `<div class="kn-col${(k.stance || null) === s ? ' cur' : ''}" style="--kc:${STANCES[s].css}"><h4>${stanceSvg(s)} ${STANCES[s].name} <small>${STANCES[s].role}</small></h4><p class="setting-desc">${esc(what[s])}</p>${rows}</div>`;
  }).join('');
  const slots = KIN_SLOTS.map((sl) => {
    const it = k.gear[sl];
    return `<div class="kn-slot" style="--rc:${it ? col(it.r) : '#555'}"><small>${KIN_SLOT_NAMES[sl]}</small>${it ? `<b>${esc(it.name)}</b>${statLines(it)}<button type="button" class="ghost tiny" data-kunequip="${sl}">Take off</button>` : '<i>none yet</i>'}</div>`;
  }).join('');
  const bag = k.bag.length ? k.bag.map((it, i) => `<div class="kn-item" style="--rc:${col(it.r)}"><b>${esc(it.name)}</b> <small>${KIN_SLOT_NAMES[it.slot]} · ${esc((KIN_RARITIES[it.r] || KIN_RARITIES[0]).name)}</small>${statLines(it)}<span class="kn-btns"><button type="button" class="tiny" data-kequip="${i}">Put on</button><button type="button" class="ghost tiny" data-kdiscard="${i}">Let go (+${1 + it.r * 2} Wishdust)</button></span></div>`).join('') : '<p class="setting-desc">Nothing yet. Bosses (1 in 4), Storied foes and now and then an elite drop its gear while it is out with you.</p>';
  root.innerHTML = `
    <div class="kn-top">
      <div><h3>${esc(name)} <small>level ${k.lv}${k.lv >= KIN.maxLv ? ' (the top)' : ''}</small></h3>
        <div class="kn-bar"><i style="width:${bar.toFixed(1)}%"></i><span>${need ? `${k.xp} / ${need} to level ${k.lv + 1}` : 'As strong as a little wish can be'}</span></div></div>
      <p class="setting-desc">${out ? 'It fights beside you in the stance you choose, and grows from the foes it sees you down.' : 'Bring it out (Cosmetics: Companion) and it will fight beside you.'} <b>U</b> changes its stance.</p>
    </div>
    <div class="kn-stances">${stanceBtns}</div>
    <h4 class="cs-h">What it does <small>a choice in each stance at levels 5, 10, 15 and 20; change them out of a fight, for nothing</small></h4>
    <div class="kn-cols">${picks}</div>
    <h4 class="cs-h">Its gear <small>${Object.entries(g).filter(([, v]) => v).map(([kk, v]) => esc(KIN_STATS[kk].text(v))).join(' · ') || 'nothing worn'}</small></h4>
    <div class="kn-slots">${slots}</div>
    <h4 class="cs-h">Found <small>${k.bag.length} of ${KIN.bag}</small></h4>
    <div class="kn-bag">${bag}</div>`;
  root.onclick = (ev) => {
    const b = ev.target.closest('button');
    if (!b || b.disabled) return;
    if (b.dataset.kstance) send({ type: 'kinStance', stance: b.dataset.kstance === 'off' ? null : b.dataset.kstance });
    else if (b.dataset.kpick) { const [s, t, i] = b.dataset.kpick.split(':'); send({ type: 'kinPick', stance: s, tier: Number(t), i: Number(i) }); }
    else if (b.dataset.kequip) send({ type: 'kinEquip', i: Number(b.dataset.kequip) });
    else if (b.dataset.kunequip) send({ type: 'kinUnequip', slot: b.dataset.kunequip });
    else if (b.dataset.kdiscard) send({ type: 'kinDiscard', i: Number(b.dataset.kdiscard) });
    else return;
    if (ui && ui.redraw) setTimeout(ui.redraw, 60);
  };
}
