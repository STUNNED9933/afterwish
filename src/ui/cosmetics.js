// (1.10) Cosmetics: a tab of the gear window with every look a hero can wear, earned or not. Hover any of them for how
// it is earned; Try on shows it on your own hero for a few seconds (only you see it, earned or not); each can be worn or
// taken off, and "Look plain" takes them all off at once (each choice is kept for when it is on again).
import { GLOWS, GLOW_IDS } from '../sim/cosmetics.js';
import { COMPANIONS } from '../sim/companions.js';
import { TITLES } from '../sim/titles.js';
import { CHAMPION_LOOKS, NM_CHAMPIONS } from '../sim/endgame.js';
import { SLOTS } from '../sim/items.js';
import { isKingdom } from '../sim/wishkeep.js';
import { RIGGED } from '../render/rigged.js';

const hex = (c) => '#' + c.toString(16).padStart(6, '0');
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const TRY_SECS = 12;

/**
 * `ui.tryOn(kind, id)`: show it on your hero for a while (the renderer's tryOn); `send`: a command.
 */
export function renderCosmetics(root, world, ui, send, tooltip) {
  const p = world.player;
  const plain = !!p.plain;
  const champRank = world.champs ? world.champs.get(world.selfPid != null ? world.selfPid : world.cur ? world.cur.pid : 0) || 0 : 0;
  const allEternal = !!p.equipped && SLOTS.every((s) => p.equipped[s] && p.equipped[s].eternal);
  const eformModel = !!RIGGED[`hero_${world.cls}_eternal`];
  const king = isKingdom(p.keep);
  const glows = p.glows || [];

  // a card: its swatch or mark, its name, worn or not, how it's earned (on hover), Try on, Wear / Take off
  const card = ({ key, kind, id, name, mark, own, on, how, wear, off, note }) => `
    <div class="cs-card${own ? '' : ' locked'}${on ? ' on' : ''}" data-how="${esc(how)}" data-name="${esc(name)}" data-own="${own ? 1 : 0}">
      <div class="cs-mark">${mark}</div>
      <div class="cs-name">${esc(name)}${on ? ' <i>worn</i>' : ''}</div>
      <div class="cs-how">${own ? (note ? esc(note) : 'Yours') : `🔒 ${esc(how)}`}</div>
      <div class="cs-btns">
        ${kind ? `<button type="button" class="ghost tiny" data-try="${kind}" data-id="${esc(id ?? '')}">Try on</button>` : ''}
        ${own && !on && wear ? `<button type="button" class="tiny primary" data-cmd='${esc(JSON.stringify(wear))}'>Wear</button>` : ''}
        ${own && on && off ? `<button type="button" class="ghost tiny" data-cmd='${esc(JSON.stringify(off))}'>Take off</button>` : ''}
      </div>
    </div>`;

  const champ = [1, 2, 3].slice(0, NM_CHAMPIONS).map((r) => card({
    kind: 'champ', id: r, name: `${CHAMPION_LOOKS[r].name} (${['first', 'second', 'third'][r - 1]})`,
    mark: `<span class="cs-orb" style="--c:${hex(CHAMPION_LOOKS[r].main)};--e:${hex(CHAMPION_LOOKS[r].edge)}">✦</span>`,
    own: champRank === r, on: champRank === r && !p.champOff,
    how: `Hold ${['first', 'second', 'third'][r - 1]} place on your class's Nightmare board in Haven (most Eternity Essence from one Nightmare boss fight, online)`,
    wear: { type: 'champLook', on: true }, off: { type: 'champLook', on: false }, note: 'Yours while you hold the place',
  })).join('');
  const forms = [
    card({ kind: 'eform', id: 1, name: 'Eternal form', mark: '<span class="cs-orb et">✧</span>', own: allEternal && eformModel, on: allEternal && !p.eformOff,
      how: eformModel ? 'Wear Eternal gear in all five slots' : 'Wear Eternal gear in all five slots (this class has no Eternal form yet)', wear: { type: 'eternalForm', on: true }, off: { type: 'eternalForm', on: false } }),
    card({ kind: 'regalia', id: 1, name: 'The Royal Mantle', mark: '<span class="cs-orb" style="--c:#ffe9a8;--e:#c8a050">♛</span>', own: king, on: king && !!p.regalia,
      how: 'Raise the Wishkeep to a kingdom (its Hearth to Eternal)', wear: { type: 'regalia', on: true }, off: { type: 'regalia', on: false } }),
  ].join('');
  const outfits = [[null, 'Original'], ['m', 'Sworn (man)'], ['f', 'Sworn (woman)']].map(([id, name]) => card({
    kind: 'outfit', id: id || '', name, mark: `<span class="cs-orb" style="--c:#9aa4b8;--e:#5a6478">${id ? (id === 'm' ? '♂' : '♀') : '◎'}</span>`,
    own: true, on: (p.outfit || null) === id, how: 'Everyone has these', wear: { type: 'outfit', id }, note: id ? "A Keep sworn's look, for every class" : 'Your class\'s own look',
  })).join('');
  const glowCards = GLOW_IDS.map((id) => card({
    kind: 'glow', id, name: GLOWS[id].name, mark: `<span class="cs-orb" style="--c:${hex(GLOWS[id].color)};--e:${hex(GLOWS[id].color)}"></span>`,
    own: glows.includes(id), on: p.glow === id, how: GLOWS[id].how, wear: { type: 'setGlow', id }, off: { type: 'setGlow', id: null },
  })).join('');
  const pets = COMPANIONS.map((C) => card({
    kind: 'pet', id: C.id, name: C.name, mark: `<span class="cs-orb pet" style="--c:${hex(C.look.body)};--e:${hex(C.look.glow)}"></span>`,
    own: C.ok(p), on: p.pet === C.id, how: C.how, wear: { type: 'pet', id: C.id }, off: { type: 'pet', id: null },
  })).join('');
  const titles = TITLES.map((T) => card({
    kind: null, id: T.id, name: T.name, mark: '<span class="cs-orb tt">❝</span>', own: T.ok(p), on: p.title === T.id, how: T.how,
    wear: { type: 'title', id: T.id }, off: { type: 'title', id: null }, note: 'Shown under your name to other players',
  })).join('');
  const count = (list) => `${list.filter(Boolean).length}`;
  const owned = count([...GLOW_IDS.map((id) => glows.includes(id)), ...COMPANIONS.map((C) => C.ok(p)), ...TITLES.map((T) => T.ok(p)), champRank > 0, allEternal, king]);
  const total = GLOW_IDS.length + COMPANIONS.length + TITLES.length + NM_CHAMPIONS + 2;
  root.innerHTML = `
    <div class="cs-top"><h3>Cosmetics</h3><span class="cs-count">${owned} of ${total} earned</span></div>
    <div class="cs-plain${plain ? ' on' : ''}">
      <div><b>Look plain</b><br><span class="setting-desc">Take off every cosmetic at once: glow, outfit, companion, title, mantle, Eternal form and the Champion's look. Your choices are kept for when you turn it off. Other players see you plain too.</span></div>
      <button type="button" class="${plain ? 'primary' : 'ghost'}" data-cmd='${JSON.stringify({ type: 'lookPlain', on: !plain })}'>${plain ? 'Plain: on' : 'Plain: off'}</button>
    </div>
    <p class="setting-desc">Hover any of them to see how it's earned. <b>Try on</b> shows it on your hero for ${TRY_SECS} seconds, earned or not; only you see that.</p>
    <h4 class="cs-h">Nightmare Champion <small>wings, a laurel and light, for the top ${NM_CHAMPIONS} of each class</small></h4><div class="cs-grid">${champ}</div>
    <h4 class="cs-h">Forms <small>the Eternal form (your Eternal gear's look) and the kingdom's mantle</small></h4><div class="cs-grid">${forms}</div>
    <h4 class="cs-h">Outfit</h4><div class="cs-grid">${outfits}</div>
    <h4 class="cs-h">Weapon glow</h4><div class="cs-grid">${glowCards}</div>
    <h4 class="cs-h">Companion</h4><div class="cs-grid">${pets}</div>
    <h4 class="cs-h">Title</h4><div class="cs-grid">${titles}</div>`;
  root.onclick = (ev) => {
    const b = ev.target.closest('button');
    if (!b) return;
    if (b.dataset.cmd) { send(JSON.parse(b.dataset.cmd)); if (ui.redraw) ui.redraw(); }
    else if (b.dataset.try) {
      const kind = b.dataset.try, raw = b.dataset.id;
      const id = kind === 'champ' ? Number(raw) : kind === 'eform' || kind === 'regalia' ? true : kind === 'outfit' ? raw || null : raw;
      ui.tryOn(kind, id, TRY_SECS);
    }
  };
  root.onmouseover = (ev) => {
    const c = ev.target.closest('.cs-card');
    if (!c || c === ui.hover) return;
    ui.hover = c;
    tooltip.show(`<div class="tt-name">${c.dataset.name}</div><div class="tt-meta">${c.dataset.own === '1' ? 'Earned' : 'Not earned yet'}</div><div>${c.dataset.how}</div>`, c);
  };
  root.onmouseleave = () => { ui.hover = null; tooltip.hide(); };
}
