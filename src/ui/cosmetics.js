// (1.10) Cosmetics: a tab of the gear window with every look a hero can wear, earned or not. Hover any of them for how
// it is earned; Try on shows it on your own hero (only you see it, earned or not) until you stop, leave the tab or close
// the window (1.12.10: no timer); each can be worn or taken off, and "Look plain" takes them all off at once (each choice
// is kept for when it is on again). (1.12.10) While Plain is on, a chosen look is "chosen", not "worn", its button stays
// Wear, and Wear asks whether to turn Plain off (else nothing would seem to happen).
import { GLOWS, GLOW_IDS, SPEC_LOOKS, specLookOk } from '../sim/cosmetics.js';
import { RIGGED, heroLook, genderOf } from '../render/rigged.js'; // (1.20.1) whose look each is
import { COMPANIONS, COMPANION_BY_ID, companionOf, bondOf, BOND_JOBS, BOND_MAX, BOND, WISHKIN } from '../sim/companions.js';
import { TITLES } from '../sim/titles.js';
import { CHAMPION_LOOKS, NM_CHAMPIONS } from '../sim/endgame.js';
import { SLOTS } from '../sim/items.js';
import { isKingdom } from '../sim/wishkeep.js';

const hex = (c) => '#' + c.toString(16).padStart(6, '0');
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/**
 * `ui.tryOn(kind, id)`: show it on your hero for a while (the renderer's tryOn); `send`: a command.
 */
export function renderCosmetics(root, world, ui, send, tooltip) {
  const p = world.player;
  const plain = !!p.plain;
  const champRank = world.champs ? world.champs.get(world.selfPid != null ? world.selfPid : world.cur ? world.cur.pid : 0) || 0 : 0;
  const allEternal = !!p.equipped && SLOTS.every((s) => p.equipped[s] && p.equipped[s].eternal);
  const king = isKingdom(p.keep);
  const glows = p.glows || [];

  const trying = ui.trying ? ui.trying() : null;
  // (1.13.8) the Eternal form covers any outfit: while it shows, outfits are greyed, and Wear or Try on asks to take it off first
  const formOn = false; // (1.19) the Eternal form is a trail at the feet now: it covers no outfit
  // a card: its swatch or mark, its name, worn or not, how it's earned (on hover), Try on, Wear / Take off
  const card = ({ key, kind, id, name, mark, own, on, how, wear, off, note, blocked }) => {
    const tried = trying && kind && trying.kind === kind && String(trying.id ?? '') === String(id ?? '');
    const shown = on && !plain; // (1.12.10) while plain, nothing is worn: it's only chosen
    return `
    <div class="cs-card${own ? '' : ' locked'}${blocked ? ' blocked' : ''}${shown ? ' on' : ''}${on && plain ? ' chosen' : ''}${tried ? ' trying' : ''}" data-how="${esc(how)}" data-name="${esc(name)}" data-own="${own ? 1 : 0}">
      <div class="cs-mark">${mark}</div>
      <div class="cs-name">${esc(name)}${shown ? ' <i>worn</i>' : on && plain ? ' <i class="hid" title="Plain is on: it shows again when Plain is off">chosen · hidden</i>' : ''}</div>
      <div class="cs-how">${blocked ? 'Hidden while your Eternal form shows' : own ? (note ? esc(note) : 'Yours') : `🔒 ${esc(how)}`}</div>
      <div class="cs-btns">
        ${kind ? `<button type="button" class="${tried ? 'primary' : 'ghost'} tiny" data-try="${tried ? '' : kind}" data-id="${esc(id ?? '')}"${blocked ? ' data-blocked="1"' : ''}>${tried ? 'Stop trying' : 'Try on'}</button>` : ''}
        ${own && (!on || plain) && wear ? `<button type="button" class="tiny primary" data-cmd='${esc(JSON.stringify(wear))}' data-wear="1"${blocked ? ' data-blocked="1"' : ''}>Wear</button>` : ''}
        ${own && on && !plain && off ? `<button type="button" class="ghost tiny" data-cmd='${esc(JSON.stringify(off))}'>Take off</button>` : ''}
      </div>
    </div>`;
  };

  const champ = [1, 2, 3].slice(0, NM_CHAMPIONS).map((r) => card({
    kind: 'champ', id: r, name: `${CHAMPION_LOOKS[r].name} (${['first', 'second', 'third'][r - 1]})`,
    mark: `<span class="cs-orb" style="--c:${hex(CHAMPION_LOOKS[r].main)};--e:${hex(CHAMPION_LOOKS[r].edge)}">✦</span>`,
    own: champRank === r, on: champRank === r && !p.champOff,
    how: `Hold ${['first', 'second', 'third'][r - 1]} place on your class's Nightmare board (in any town; most Eternity Essence from one Nightmare boss fight, online)`,
    wear: { type: 'champLook', on: true }, off: { type: 'champLook', on: false }, note: 'Yours while you hold the place',
  })).join('');
  const trails = [
    card({ kind: 'eform', id: 1, name: 'Eternal trail', mark: '<span class="cs-orb et">✧</span>', own: allEternal, on: allEternal && !p.eformOff,
      how: 'Wear Eternal gear in all five slots: a ribbon of white-gold light streams behind you as you move', wear: { type: 'eternalForm', on: true }, off: { type: 'eternalForm', on: false } }),
  ].join('');
  const crowns = [
    card({ kind: 'regalia', id: 1, name: 'The Royal Crown', mark: '<span class="cs-orb" style="--c:#ffe9a8;--e:#c8a050">♛</span>', own: king, on: king && !!p.regalia,
      how: 'Raise the Wishkeep to a kingdom (its Hearth to Eternal): a gold crown floats over your head', wear: { type: 'regalia', on: true }, off: { type: 'regalia', on: false } }),
  ].join('');
  // (1.20.1) every look says whose it is, a man's (♂) or a woman's (♀); a subclass's earned look sits with them
  const cls = world.cls || p.cls;
  const sex = (outfit) => genderOf(RIGGED[`hero_${heroLook(cls, p.spec, false, outfit, null)}`]);
  const SL = SPEC_LOOKS[p.spec];
  const looks = [[null, SL ? 'Original (masked)' : 'Original', 'Your class\'s own look', true, 'Everyone has these'], ['m', 'Sworn (man)', "A Keep sworn's look, for every class", true, 'Everyone has these'], ['f', 'Sworn (woman)', "A Keep sworn's look, for every class", true, 'Everyone has these']];
  if (SL) looks.splice(1, 0, ['u', SL.name, 'Your subclass\'s own look, face showing', specLookOk(p), `Beat ${SL.bossName} on Nightmare`]);
  const outfits = looks.map(([id, name, note, own, how]) => {
    const g = sex(id);
    return card({
      kind: 'outfit', id: id || '', name, mark: `<span class="cs-orb" style="--c:#9aa4b8;--e:#5a6478">${g === 'f' ? '♀' : '♂'}</span>`,
      own, on: own && (p.outfit || null) === id, blocked: formOn, how, wear: { type: 'outfit', id }, note: `${note} · ${g === 'f' ? "a woman's" : "a man's"}`,
    });
  }).join('');
  const glowCards = GLOW_IDS.map((id) => card({
    kind: 'glow', id, name: GLOWS[id].name, mark: `<span class="cs-orb" style="--c:${hex(GLOWS[id].color)};--e:${hex(GLOWS[id].color)}"></span>`,
    own: glows.includes(id), on: p.glow === id, how: GLOWS[id].how, wear: { type: 'setGlow', id }, off: { type: 'setGlow', id: null },
  })).join('');
  // (1.20) one companion, the Wishkin, in every shape it has learned; one bond and one name
  const met = !!p.wishkin;
  const pets = met ? COMPANIONS.map((C) => card({
    kind: 'pet', id: C.id, name: C.name, mark: `<span class="cs-orb pet" style="--c:${hex(C.look.body)};--e:${hex(C.look.glow)}"></span>`,
    own: C.ok(p), on: p.pet === C.id, how: C.how, wear: { type: 'pet', id: C.id }, off: { type: 'pet', id: null },
  })).join('') : '';
  const outId = companionOf(p);
  let bond = '';
  if (met) {
    const C = COMPANION_BY_ID[outId || p.pet] || COMPANION_BY_ID.bunny, B = bondOf(p);
    const pct = B.next ? Math.min(100, ((B.xp - B.from) / (B.next - B.from)) * 100) : 100;
    const jobs = BOND_JOBS.map((J) => `<li class="${B.lv >= J.at ? 'on' : ''}"><b>${B.lv >= J.at ? '✓' : `Bond ${J.at}`}</b> <span><i>${esc(J.name)}.</i> ${esc(J.text)}.</span></li>`).join('');
    bond = `<div class="bd-card" style="--c:${hex(C.look.glow)}">
      <div class="bd-top"><span class="cs-orb pet" style="--c:${hex(C.look.body)};--e:${hex(C.look.glow)}"></span>
        <div class="bd-who"><b>${esc(B.name || WISHKIN)}</b><small>${B.name ? 'Wishkin · ' : ''}${outId ? `as ${esc(C.name)}` : 'resting'} · Bond ${B.lv}${B.lv >= BOND_MAX ? ' · Kindred' : ''}</small></div>
        <form class="bd-name"><input type="text" maxlength="14" placeholder="Give it a name" value="${esc(B.name)}" aria-label="Your Wishkin's name"><button type="submit" class="ghost tiny">Name</button></form></div>
      <div class="bd-bar"><i style="width:${pct.toFixed(1)}%"></i><span>${B.next ? `${B.xp - B.from} / ${B.next - B.from} to Bond ${B.lv + 1}` : 'The closest of friends'}</span></div>
      <p class="setting-desc">A little wish that hasn't decided what to be. It can take any shape below that you have earned, and it stays itself in all of them: one bond, one name. It grows closer through the fights it sees you through (a boss most of all), and a pat now and then: right-click it.</p>
      <ul class="bd-jobs">${jobs}</ul></div>`;
    void BOND;
  } else {
    bond = `<div class="bd-card bd-locked"><p class="setting-desc">★ <b>Special Quest.</b> You haven't met your companion yet. Pip, the child watching the town gate, has heard about a white bunny on the Greenwood road that sometimes isn't a bunny (from level 4, after her Red Scarf).</p></div>`;
  }
  const titles = TITLES.map((T) => card({
    kind: null, id: T.id, name: T.name, mark: '<span class="cs-orb tt">❝</span>', own: T.ok(p), on: p.title === T.id, how: T.how,
    wear: { type: 'title', id: T.id }, off: { type: 'title', id: null }, note: 'Shown under your name to other players',
  })).join('');
  const count = (list) => `${list.filter(Boolean).length}`;
  const owned = count([...GLOW_IDS.map((id) => glows.includes(id)), ...COMPANIONS.map((C) => !!p.wishkin && C.ok(p)), ...TITLES.map((T) => T.ok(p)), champRank > 0, allEternal, king]);
  const total = GLOW_IDS.length + COMPANIONS.length + TITLES.length + NM_CHAMPIONS + 2;
  root.innerHTML = `
    <div class="cs-top"><h3>Cosmetics</h3><span class="cs-count">${owned} of ${total} earned</span></div>
    <div class="cs-plain${plain ? ' on' : ''}">
      <div><b>Look plain</b><br><span class="setting-desc">Take off every cosmetic at once: glow, outfit, companion, title, crown, Eternal trail and the Champion's look. Your choices are kept for when you turn it off. Other players see you plain too.</span></div>
      <button type="button" class="${plain ? 'primary' : 'ghost'}" data-cmd='${JSON.stringify({ type: 'lookPlain', on: !plain })}'>${plain ? 'Plain: on' : 'Plain: off'}</button>
    </div>
    <p class="setting-desc">Hover any of them to see how it's earned. <b>Try on</b> shows it on your hero, earned or not, until you stop or leave this tab; only you see that.</p>
    <div id="cs-plain-ask" class="cs-ask hidden" role="alertdialog" aria-live="assertive"></div>
    <h4 class="cs-h">Nightmare Champion <small>wings, a laurel and light, for the top ${NM_CHAMPIONS} of each class</small></h4><div class="cs-grid">${champ}</div>
    <h4 class="cs-h">Trails <small>light that follows you as you move</small></h4><div class="cs-grid">${trails}</div>
    <h4 class="cs-h">Crown <small>the kingdom's, for its keeper</small></h4><div class="cs-grid">${crowns}</div>
    <h4 class="cs-h">Outfit</h4><div class="cs-grid">${outfits}</div>
    <h4 class="cs-h">Weapon glow</h4><div class="cs-grid">${glowCards}</div>
    <h4 class="cs-h">Companion <small>the Wishkin: one friend, many shapes</small></h4>${bond}<div class="cs-grid">${pets}</div>
    <h4 class="cs-h">Title</h4><div class="cs-grid">${titles}</div>`;
  const nameForm = root.querySelector('.bd-name');
  if (nameForm) nameForm.addEventListener('submit', (ev) => {
    ev.preventDefault();
    send({ type: 'petName', id: outId || p.pet || 'bunny', name: nameForm.querySelector('input').value });
    if (ui.redraw) ui.redraw();
  });
  root.onclick = (ev) => {
    const b = ev.target.closest('button');
    if (!b) return;
    const ask = root.querySelector('#cs-plain-ask');
    if (b.dataset.ask) {
      // (1.12.10) the answer to "Plain is on"
      const cmd = JSON.parse(b.dataset.cmdJson || 'null');
      ask.classList.add('hidden');
      if (b.dataset.ask === 'unform') {
        // (1.13.8) take the Eternal form off, then wear (or try on) the outfit
        p.eformOff = true; // (shown at once; online the server agrees a moment later)
        send({ type: 'eternalForm', on: false });
        if (cmd && cmd.tryId !== undefined) ui.tryOn('outfit', cmd.tryId);
        else if (cmd) send(cmd);
        if (ui.redraw) ui.redraw();
        return;
      }
      if (b.dataset.ask === 'unplain') {
        send({ type: 'lookPlain', on: false });
        if (cmd) send(cmd);
        if (ui.redraw) ui.redraw();
      } else if (b.dataset.ask === 'keep' && cmd) {
        send(cmd); // chosen, still hidden
        if (ui.redraw) ui.redraw();
      }
      return;
    }
    if (b.dataset.blocked) {
      // (1.13.8) the Eternal form shows: an outfit can't be seen under it, so say so rather than seem to do nothing
      const tryIt = 'try' in b.dataset;
      const cmd = tryIt ? JSON.stringify({ tryId: b.dataset.id || null }) : b.dataset.cmd;
      ask.innerHTML = `<b>Your Eternal form is showing</b>, and it covers any outfit${tryIt ? ', even one you try on' : ''}. Take the form off first (you can put it back on under Forms, or in the Eternal tab).<div class="cs-ask-btns"><button type="button" class="primary tiny" data-ask="unform" data-cmd-json='${esc(cmd)}'>Take off the form and ${tryIt ? 'try it on' : 'wear it'}</button><button type="button" class="ghost tiny" data-ask="cancel">Keep the form</button></div>`;
      ask.classList.remove('hidden');
      ask.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      return;
    }
    if (b.dataset.wear && plain) {
      // (1.12.10) Plain is on: say so, instead of wearing it where nothing would show
      ask.innerHTML = `<b>Plain is on</b>, so no cosmetics show, on you or to others.<div class="cs-ask-btns"><button type="button" class="primary tiny" data-ask="unplain" data-cmd-json='${esc(b.dataset.cmd)}'>Turn Plain off and wear it</button><button type="button" class="ghost tiny" data-ask="keep" data-cmd-json='${esc(b.dataset.cmd)}'>Choose it, stay plain</button><button type="button" class="ghost tiny" data-ask="cancel">Cancel</button></div>`;
      ask.classList.remove('hidden');
      ask.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      return;
    }
    if (b.dataset.cmd) { send(JSON.parse(b.dataset.cmd)); if (ui.redraw) ui.redraw(); }
    else if ('try' in b.dataset) {
      const kind = b.dataset.try, raw = b.dataset.id;
      if (!kind) return ui.tryOn(null); // Stop trying
      const id = kind === 'champ' ? Number(raw) : kind === 'eform' || kind === 'regalia' ? true : kind === 'outfit' ? raw || null : raw;
      ui.tryOn(kind, id);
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
